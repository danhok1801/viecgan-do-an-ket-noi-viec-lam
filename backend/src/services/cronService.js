import { pool } from '../config/db.js';
import * as reputationService from './reputationService.js';

let cronInterval = null;

/**
 * 1. Tự động hoàn thành ca làm việc sau 48 giờ kể từ lúc ca kết thúc (shift_end_at)
 * - Worker được cộng điểm hoàn thành ca (BR-REP-01: +2)
 * - NTD bị trừ điểm vì quên xác nhận quá 48 giờ (BR-REP-13: -3)
 */
async function processAutoCompleteShifts() {
  const client = await pool.connect();
  try {
    const expiredApps = await client.query(`
      SELECT a.id AS application_id, a.worker_id, a.job_id, j.employer_id, j.title AS job_title
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      WHERE a.status = 'accepted'
        AND j.shift_end_at IS NOT NULL
        AND j.shift_end_at < NOW() - INTERVAL '48 hours'
      LIMIT 50
    `);

    for (const app of expiredApps.rows) {
      try {
        await client.query('BEGIN');

        // Cập nhật application thành completed
        await client.query(
          `UPDATE applications 
           SET status = 'completed', completed_at = NOW(), updated_at = NOW() 
           WHERE id = $1 AND status = 'accepted'`,
          [app.application_id]
        );

        // Tăng số việc hoàn thành cho worker
        await client.query(
          `UPDATE worker_profiles 
           SET completed_jobs_count = completed_jobs_count + 1 
           WHERE user_id = $1`,
          [app.worker_id]
        );

        // Kiểm tra cặp đối tác (BR-REP-15)
        const canAward = await reputationService.checkPairLimit(app.worker_id, app.employer_id, client);
        if (canAward) {
          // Cộng điểm cho worker
          await reputationService.applyReputation({
            userId: app.worker_id,
            ruleCode: 'BR-REP-01',
            ruleTier: 'default',
            refType: 'application',
            refId: app.application_id,
            reason: `Ca tự động hoàn thành sau 48 giờ ("${app.job_title}")`,
            client
          });
        }

        // Trừ điểm NTD do quên xác nhận quá 48 giờ (BR-REP-13: -3)
        await reputationService.applyReputation({
          userId: app.employer_id,
          ruleCode: 'BR-REP-13',
          ruleTier: 'default',
          refType: 'application',
          refId: app.application_id,
          reason: `Quá 48 giờ chưa xác nhận hoàn thành ca "${app.job_title}"`,
          client
        });

        // Kiểm tra xem job đã hoàn thành toàn bộ chưa
        const remaining = await client.query(
          `SELECT COUNT(*)::int AS c FROM applications WHERE job_id = $1 AND status = 'accepted'`,
          [app.job_id]
        );
        if (remaining.rows[0].c === 0) {
          await client.query(
            `UPDATE jobs SET status = 'completed', updated_at = NOW() WHERE id = $1 AND status <> 'completed'`,
            [app.job_id]
          );
        }

        // Gửi thông báo
        await client.query(
          `INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)`,
          [
            app.worker_id,
            'Ca làm đã tự động hoàn thành!',
            `Ca làm "${app.job_title}" đã được hệ thống tự động hoàn tất sau 48 giờ. Bạn đã được cộng điểm uy tín và có thể ứng tuyển ca mới.`
          ]
        );

        await client.query(
          `INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)`,
          [
            app.employer_id,
            'Hệ thống tự động đóng ca làm việc',
            `Ca làm "${app.job_title}" đã tự động hoàn tất do quá 48 giờ chưa xác nhận. Điểm uy tín của bạn bị trừ 3 điểm (BR-REP-13).`
          ]
        );

        await client.query('COMMIT');
        console.log(`[CRON] Auto-completed application #${app.application_id} (job: ${app.job_title})`);
      } catch (err) {
        await client.query('ROLLBACK');
        console.error(`[CRON] Error auto-completing app #${app.application_id}:`, err.message);
      }
    }
  } catch (err) {
    console.error('[CRON] processAutoCompleteShifts error:', err.message);
  } finally {
    client.release();
  }
}

/**
 * 2. Tự động xử lý báo vắng mặt khi Worker không phản hồi trong vòng 24 giờ
 * - Chuyển sang 'no_show'
 * - Phạt bùng ca: lần đầu (-15) hoặc lần 2+ (-25) trong 30 ngày
 */
async function processExpiredNoShowPending() {
  const client = await pool.connect();
  try {
    const expiredNoShows = await client.query(`
      SELECT a.id AS application_id, a.worker_id, a.job_id, j.employer_id, j.title AS job_title
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      WHERE a.status = 'no_show_pending'
        AND (a.no_show_response IS NULL OR a.no_show_response = 'none')
        AND a.no_show_reported_at < NOW() - INTERVAL '24 hours'
      LIMIT 50
    `);

    for (const app of expiredNoShows.rows) {
      try {
        await client.query('BEGIN');

        // Cập nhật sang no_show
        await client.query(
          `UPDATE applications 
           SET status = 'no_show', updated_at = NOW() 
           WHERE id = $1`,
          [app.application_id]
        );

        // Kiểm tra xem trong 30 ngày qua worker đã từng bị no_show chưa
        const priorNoShowCheck = await client.query(`
          SELECT COUNT(*)::int AS count
          FROM reputation_events
          WHERE user_id = $1 AND rule_code = 'BR-REP-04'
            AND created_at > NOW() - INTERVAL '30 days'
        `, [app.worker_id]);

        const isRepeat = (priorNoShowCheck.rows[0]?.count || 0) > 0;
        const tier = isRepeat ? 'repeat' : 'first';
        const reason = isRepeat
          ? `Bùng ca lần lặp lại trong 30 ngày ("${app.job_title}")`
          : `Bùng ca, không phản hồi sau 24 giờ ("${app.job_title}")`;

        await reputationService.applyReputation({
          userId: app.worker_id,
          ruleCode: 'BR-REP-04',
          ruleTier: tier,
          refType: 'application',
          refId: app.application_id,
          reason,
          client
        });

        // Báo cho NTD và Worker
        await client.query(
          `INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)`,
          [
            app.worker_id,
            'Xác nhận vắng mặt ca làm việc',
            `Bạn không phản hồi thông báo vắng mặt ca "${app.job_title}" trong 24 giờ. Hệ thống đã xác nhận trạng thái bùng ca và trừ điểm uy tín.`
          ]
        );

        await client.query(
          `INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)`,
          [
            app.employer_id,
            'Xử lý vắng mặt thành công',
            `Ứng viên không phản hồi yêu cầu vắng mặt ca "${app.job_title}". Hệ thống đã ghi nhận trạng thái bùng ca của ứng viên.`
          ]
        );

        await client.query('COMMIT');
        console.log(`[CRON] Processed expired no-show for app #${app.application_id}`);
      } catch (err) {
        await client.query('ROLLBACK');
        console.error(`[CRON] Error processing expired no-show for app #${app.application_id}:`, err.message);
      }
    }
  } catch (err) {
    console.error('[CRON] processExpiredNoShowPending error:', err.message);
  } finally {
    client.release();
  }
}

/**
 * 3. Tự động hiển thị đánh giá ẩn sau 7 ngày (chống trả đũa)
 */
async function processRevealBlindReviews() {
  const client = await pool.connect();
  try {
    const hiddenReviews = await client.query(`
      SELECT r.id, r.reviewee_id, r.rating, j.title AS job_title
      FROM reviews r
      JOIN jobs j ON j.id = r.job_id
      WHERE r.is_visible = FALSE
        AND r.created_at < NOW() - INTERVAL '7 days'
      LIMIT 50
    `);

    for (const r of hiddenReviews.rows) {
      try {
        await client.query('BEGIN');
        await client.query(
          `UPDATE reviews SET is_visible = TRUE, visible_at = NOW() WHERE id = $1`,
          [r.id]
        );

        // Áp điểm BR-REP-02 theo số sao
        const tier = String(r.rating);
        await reputationService.applyReputation({
          userId: r.reviewee_id,
          ruleCode: 'BR-REP-02',
          ruleTier: tier,
          refType: 'review',
          refId: r.id,
          reason: `Đánh giá ${r.rating} sao từ ca "${r.job_title}" (tự động hiển thị sau 7 ngày)`,
          client
        });

        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        console.error(`[CRON] Error revealing review #${r.id}:`, err.message);
      }
    }
  } catch (err) {
    console.error('[CRON] processRevealBlindReviews error:', err.message);
  } finally {
    client.release();
  }
}

/**
 * 4. Tự động mở khóa ứng tuyển cho Worker khi hết hạn apply_locked_until
 */
async function processUnlockExpiredWorkers() {
  try {
    const res = await pool.query(`
      UPDATE worker_profiles
      SET apply_locked_until = NULL
      WHERE apply_locked_until IS NOT NULL AND apply_locked_until <= NOW()
      RETURNING user_id
    `);

    for (const row of res.rows) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)`,
        [
          row.user_id,
          'Mở khóa ứng tuyển 🎉',
          'Thời hạn tạm khóa ứng tuyển của bạn đã kết thúc. Bạn hiện có thể tiếp tục ứng tuyển các công việc trên ViệcGần. Hãy giữ uy tín trong các ca làm tới nhé!'
        ]
      );
    }
  } catch (err) {
    console.error('[CRON] processUnlockExpiredWorkers error:', err.message);
  }
}

/**
 * Phân tích thời điểm bắt đầu và kết thúc ca làm từ chuỗi shift và created_at
 */
export function parseShiftTimes(shift, createdAt = new Date()) {
  if (!shift) return { startAt: null, endAt: null };
  const str = String(shift).trim();

  const timeMatch = str.match(/(\d{1,2}):(\d{2})\D+(\d{1,2}):(\d{2})/);
  if (!timeMatch) return { startAt: null, endAt: null };

  const startH = parseInt(timeMatch[1], 10);
  const startM = parseInt(timeMatch[2], 10);
  const endH = parseInt(timeMatch[3], 10);
  const endM = parseInt(timeMatch[4], 10);

  const dateMatch = str.match(/\((\d{1,2})[-/](\d{1,2})\)/);

  const baseDate = new Date(createdAt);
  let year = baseDate.getFullYear();
  let month = baseDate.getMonth();
  let day = baseDate.getDate();

  if (dateMatch) {
    day = parseInt(dateMatch[1], 10);
    month = parseInt(dateMatch[2], 10) - 1;
  }

  const startAt = new Date(year, month, day, startH, startM, 0, 0);
  let endAt = new Date(year, month, day, endH, endM, 0, 0);

  if (endAt <= startAt) {
    endAt.setDate(endAt.getDate() + 1);
  }

  return { startAt, endAt };
}

/**
 * 5. Tự động xử lý và hủy các việc làm quá giờ kết thúc hoặc đến giờ ca làm mà không có ai nhận
 * - Nếu ca làm đã quá giờ kết thúc (shift_end_at <= NOW()):
 *   + Nếu chưa có ai nhận (accepted_count = 0) -> Chuyển thành 'cancelled' (ĐÃ BỊ HỦY)
 *   + Từ chối tất cả các đơn pending còn lại
 *   + Gửi thông báo đến Nhà tuyển dụng
 * - Nếu ca làm đã bắt đầu (shift_start_at <= NOW() < shift_end_at):
 *   + Nếu accepted_count > 0 -> chuyển thành 'filled' (khóa nhận thêm để đi làm)
 *   + Nếu accepted_count = 0 -> chuyển thành 'cancelled' (tự động hủy tin vì ca đã bắt đầu mà không ai nhận)
 */
export async function processAutoLockExpiredJobs() {
  const client = await pool.connect();
  try {
    // Quét tất cả các việc làm đang mở tuyển (status = 'open')
    const openJobs = await client.query(`
      SELECT j.id, j.employer_id, j.title, j.shift, j.shift_start_at, j.shift_end_at, j.slots, j.created_at,
             (SELECT COUNT(*)::int FROM applications WHERE job_id = j.id AND status = 'accepted') AS accepted_count
      FROM jobs j
      WHERE j.status = 'open'
      LIMIT 200
    `);

    const now = new Date();

    for (const job of openJobs.rows) {
      let startAt = job.shift_start_at ? new Date(job.shift_start_at) : null;
      let endAt = job.shift_end_at ? new Date(job.shift_end_at) : null;

      // Nếu thiếu startAt hoặc endAt, tự động phân tích từ chuỗi shift
      if (!startAt || !endAt || isNaN(startAt.getTime()) || isNaN(endAt.getTime())) {
        const parsed = parseShiftTimes(job.shift, job.created_at);
        if (!startAt && parsed.startAt) startAt = parsed.startAt;
        if (!endAt && parsed.endAt) endAt = parsed.endAt;

        // Nếu vẫn không có endAt, nhưng job đã tạo hơn 24 giờ
        if (!endAt && job.created_at && (now.getTime() - new Date(job.created_at).getTime() > 24 * 3600 * 1000)) {
          endAt = new Date(new Date(job.created_at).getTime() + 12 * 3600 * 1000);
        }
      }

      const acceptedCount = job.accepted_count || 0;
      const slots = job.slots || 1;

      // Kiểm tra xem đã quá giờ kết thúc hoặc quá giờ bắt đầu chưa
      const isPastEnd = endAt && endAt <= now;
      const isPastStart = startAt && startAt <= now;

      if (isPastEnd || isPastStart) {
        try {
          await client.query('BEGIN');

          const endTimeStr = endAt ? endAt.toLocaleTimeString('vi-VN', {
            timeZone: 'Asia/Ho_Chi_Minh',
            hour: '2-digit',
            minute: '2-digit',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          }) : 'thời hạn ca';

          const startTimeStr = startAt ? startAt.toLocaleTimeString('vi-VN', {
            timeZone: 'Asia/Ho_Chi_Minh',
            hour: '2-digit',
            minute: '2-digit',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          }) : 'giờ bắt đầu';

          if (isPastEnd) {
            // ĐÃ QUÁ GIỜ KẾT THÚC VIỆC
            if (acceptedCount === 0) {
              // KHÔNG CÓ AI NHẬN -> HỦY CÔNG VIỆC
              await client.query(
                `UPDATE jobs 
                 SET status = 'cancelled', 
                     hidden_reason = $1, 
                     updated_at = NOW() 
                 WHERE id = $2 AND status = 'open'`,
                [`Ca làm việc đã quá giờ kết thúc (${endTimeStr}) mà không có người nhận việc - Hệ thống đã tự động hủy tin.`, job.id]
              );

              // Tự động từ chối các đơn pending còn lại
              await client.query(
                `UPDATE applications 
                 SET status = 'rejected', 
                     note = $1, 
                     updated_at = NOW() 
                 WHERE job_id = $2 AND status = 'pending'`,
                [`Ca làm việc đã quá giờ kết thúc (${endTimeStr}) và không có người nhận việc - Hệ thống đã tự động hủy tin.`, job.id]
              );

              // Gửi thông báo đến Nhà tuyển dụng
              await client.query(
                `INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)`,
                [
                  job.employer_id,
                  'Tin tuyển dụng đã tự động bị hủy',
                  `Tin tuyển dụng "${job.title}" đã tự động bị hủy do đã quá giờ kết thúc ca làm (${endTimeStr}) mà không có người nhận việc.`
                ]
              );

              console.log(`[CRON] Đã hủy job #${job.id} ("${job.title}") do quá giờ kết thúc việc mà không có người nhận.`);
            } else {
              // Đã có người nhận -> Chuyển thành filled nếu chưa đủ, hoặc giữ để tự động hoàn thành
              await client.query(
                `UPDATE jobs 
                 SET status = 'filled', 
                     hidden_reason = $1, 
                     updated_at = NOW() 
                 WHERE id = $2 AND status = 'open'`,
                [`Ca làm đã kết thúc lúc ${endTimeStr} (${acceptedCount}/${slots} người đã nhận)`, job.id]
              );
            }
          } else if (isPastStart) {
            // ĐÃ BẮT ĐẦU CA NHƯNG CHƯA ĐẾN GIỜ KẾT THÚC
            if (acceptedCount === 0) {
              // Ca đã bắt đầu mà không có ai nhận -> Hủy tin
              await client.query(
                `UPDATE jobs 
                 SET status = 'cancelled', 
                     hidden_reason = $1, 
                     updated_at = NOW() 
                 WHERE id = $2 AND status = 'open'`,
                [`Ca làm đã bắt đầu lúc ${startTimeStr} nhưng không có ai nhận việc - Hệ thống đã tự động hủy tin.`, job.id]
              );

              // Tự động từ chối các đơn pending còn lại
              await client.query(
                `UPDATE applications 
                 SET status = 'rejected', 
                     note = $1, 
                     updated_at = NOW() 
                 WHERE job_id = $2 AND status = 'pending'`,
                [`Ca làm đã bắt đầu lúc ${startTimeStr} - Hệ thống tự động đóng tiếp nhận và xét duyệt đơn.`, job.id]
              );

              // Gửi thông báo đến Nhà tuyển dụng
              await client.query(
                `INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)`,
                [
                  job.employer_id,
                  'Tin tuyển dụng đã tự động bị hủy',
                  `Tin tuyển dụng "${job.title}" đã tự động bị hủy do đã đến giờ ca làm bắt đầu (${startTimeStr}) mà không có người nhận việc.`
                ]
              );

              console.log(`[CRON] Đã hủy job #${job.id} ("${job.title}") do ca làm bắt đầu mà không có ai nhận.`);
            } else {
              // Đã nhận được 1 phần người -> Khóa nhận thêm
              await client.query(
                `UPDATE jobs 
                 SET status = 'filled', 
                     hidden_reason = $1, 
                     updated_at = NOW() 
                 WHERE id = $2 AND status = 'open'`,
                [`Ca làm đã bắt đầu lúc ${startTimeStr} - Đã tự động khóa nhận thêm (${acceptedCount}/${slots} người)`, job.id]
              );
            }
          }

          await client.query('COMMIT');
        } catch (err) {
          await client.query('ROLLBACK');
          console.error(`[CRON] Lỗi khi xử lý job #${job.id}:`, err.message);
        }
      }
    }
  } catch (err) {
    console.error('[CRON] processAutoLockExpiredJobs error:', err.message);
  } finally {
    client.release();
  }
}

/**
 * Chạy toàn bộ chu trình kiểm tra nền
 */
export async function runCronJobs() {
  await processAutoLockExpiredJobs();
  await processAutoCompleteShifts();
  await processExpiredNoShowPending();
  await processRevealBlindReviews();
  await processUnlockExpiredWorkers();
}

/**
 * Khởi động bộ lập lịch nền (chạy mỗi 2 phút)
 */
export function startCronService() {
  if (cronInterval) return;
  console.log('⏰ Dịch vụ tự động hóa uy tín & khóa tin thời gian thực (Cron) đã kích hoạt (chu kỳ 1 phút).');
  // Chạy ngay 1 lần khi server vừa start
  runCronJobs().catch(e => console.error('[CRON Init Error]', e.message));
  // Lặp lại mỗi 1 phút
  cronInterval = setInterval(() => {
    runCronJobs().catch(e => console.error('[CRON Execution Error]', e.message));
  }, 1 * 60 * 1000);
}

export function stopCronService() {
  if (cronInterval) {
    clearInterval(cronInterval);
    cronInterval = null;
  }
}
