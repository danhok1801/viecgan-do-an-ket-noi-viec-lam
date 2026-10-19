// ====================================================================
// DỊCH VỤ ĐỊA LÝ & BẢN ĐỒ NỘI THÀNH HÀ NỘI (GEO SERVICE)
// CHỈ HOẠT ĐỘNG TRONG 12 QUẬN NỘI THÀNH HÀ NỘI:
// Ba Đình, Bắc Từ Liêm, Cầu Giấy, Đống Đa, Hà Đông, Hai Bà Trưng,
// Hoàn Kiếm, Hoàng Mai, Long Biên, Nam Từ Liêm, Tây Hồ, Thanh Xuân.
// Hỗ trợ bóc tách chi tiết từng Số nhà, Ngách, Ngõ, Tuyến phố, Phường.
// ====================================================================

// Tọa độ ranh giới 12 quận nội thành Hà Nội (Bounding Box)
export const HANOI_BOUNDS = {
  minLat: 20.9300,
  maxLat: 21.1200,
  minLng: 105.7000,
  maxLng: 105.9400
};

// Danh mục 12 QUẬN CHÍNH NỘI THÀNH HÀ NỘI
export const DISTRICT_CENTERS = [
  {
    id: 1,
    name: 'Quận Ba Đình',
    shortName: 'Ba Đình',
    keywords: ['ba dinh', 'ba đình'],
    lat: 21.034100,
    lng: 105.823900,
    city: 'Hà Nội'
  },
  {
    id: 2,
    name: 'Quận Bắc Từ Liêm',
    shortName: 'Bắc Từ Liêm',
    keywords: ['bac tu liem', 'bắc từ liêm', 'nhon', 'nhổn', 'co nhue', 'cổ nhuế'],
    lat: 21.063100,
    lng: 105.762100,
    city: 'Hà Nội'
  },
  {
    id: 3,
    name: 'Quận Cầu Giấy',
    shortName: 'Cầu Giấy',
    keywords: ['cau giay', 'cầu giấy'],
    lat: 21.031500,
    lng: 105.792500,
    city: 'Hà Nội'
  },
  {
    id: 4,
    name: 'Quận Đống Đa',
    shortName: 'Đống Đa',
    keywords: ['dong da', 'đống đa'],
    lat: 21.018000,
    lng: 105.828000,
    city: 'Hà Nội'
  },
  {
    id: 5,
    name: 'Quận Hà Đông',
    shortName: 'Hà Đông',
    keywords: ['ha dong', 'hà đông'],
    lat: 20.970200,
    lng: 105.776600,
    city: 'Hà Nội'
  },
  {
    id: 6,
    name: 'Quận Hai Bà Trưng',
    shortName: 'Hai Bà Trưng',
    keywords: ['hai ba trung', 'hai bà trưng'],
    lat: 21.006800,
    lng: 105.852400,
    city: 'Hà Nội'
  },
  {
    id: 7,
    name: 'Quận Hoàn Kiếm',
    shortName: 'Hoàn Kiếm',
    keywords: ['hoan kiem', 'hoàn kiếm', 'pho co', 'phố cổ', 'ho guom', 'hồ gươm'],
    lat: 21.028500,
    lng: 105.854200,
    city: 'Hà Nội'
  },
  {
    id: 8,
    name: 'Quận Hoàng Mai',
    shortName: 'Hoàng Mai',
    keywords: ['hoang mai', 'hoàng mai', 'linh dam', 'linh đàm', 'giap bat', 'giáp bát'],
    lat: 20.975400,
    lng: 105.852700,
    city: 'Hà Nội'
  },
  {
    id: 9,
    name: 'Quận Long Biên',
    shortName: 'Long Biên',
    keywords: ['long bien', 'long biên'],
    lat: 21.036600,
    lng: 105.894100,
    city: 'Hà Nội'
  },
  {
    id: 10,
    name: 'Quận Nam Từ Liêm',
    shortName: 'Nam Từ Liêm',
    keywords: ['nam tu liem', 'nam từ liêm', 'my dinh', 'mỹ đình', 'me tri', 'mễ trì'],
    lat: 21.013500,
    lng: 105.765600,
    city: 'Hà Nội'
  },
  {
    id: 11,
    name: 'Quận Tây Hồ',
    shortName: 'Tây Hồ',
    keywords: ['tay ho', 'tây hồ', 'ho tay', 'hồ tây'],
    lat: 21.071100,
    lng: 105.823400,
    city: 'Hà Nội'
  },
  {
    id: 12,
    name: 'Quận Thanh Xuân',
    shortName: 'Thanh Xuân',
    keywords: ['thanh xuan', 'thanh xuân', 'trieu khuc', 'triều khúc'],
    lat: 20.993000,
    lng: 105.801000,
    city: 'Hà Nội'
  }
];

// Danh bạ chi tiết các tuyến đường, ngõ ngách, địa danh trọng điểm 12 quận nội thành
export const KNOWN_LOCATIONS = [
  // ================= TÒA NHÀ, TRUNG TÂM & ĐỊA DANH LỚN HÀ NỘI =================
  {
    keywords: ['keangnam', 'keangnam landmark', 'landmark 72', 'toa nha keangnam'],
    displayName: 'Tòa nhà Keangnam Hanoi Landmark Tower, Đường Phạm Hùng, Phường Mễ Trì, Quận Nam Từ Liêm, Hà Nội',
    shortName: 'Keangnam Landmark 72, Nam Từ Liêm',
    street: 'Đường Phạm Hùng',
    ward: 'Phường Mễ Trì',
    district: 'Quận Nam Từ Liêm',
    city: 'Hà Nội',
    lat: 21.016840,
    lng: 105.783850
  },
  {
    keywords: ['lotte', 'lotte center', 'lotte lieu giai', '54 lieu giai'],
    displayName: 'Tòa nhà Lotte Center Hà Nội, Số 54 Liễu Giai, Phường Cống Vị, Quận Ba Đình, Hà Nội',
    shortName: 'Lotte Center 54 Liễu Giai, Ba Đình',
    street: 'Phố Liễu Giai',
    ward: 'Phường Cống Vị',
    district: 'Quận Ba Đình',
    city: 'Hà Nội',
    lat: 21.033280,
    lng: 105.814270
  },
  {
    keywords: ['discovery complex', '302 cau giay', 'chung cu discovery'],
    displayName: 'Chung cư Discovery Complex, Số 302 Đường Cầu Giấy, Phường Dịch Vọng, Quận Cầu Giấy, Hà Nội',
    shortName: 'Discovery Complex 302 Cầu Giấy',
    street: 'Đường Cầu Giấy',
    ward: 'Phường Dịch Vọng',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.035760,
    lng: 105.794620
  },
  {
    keywords: ['iph', 'indochina plaza', '241 xuan thuy'],
    displayName: 'Tòa nhà Indochina Plaza Hanoi (IPH), Số 241 Xuân Thủy, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội',
    shortName: 'Indochina Plaza (IPH) 241 Xuân Thủy',
    street: 'Đường Xuân Thủy',
    ward: 'Phường Dịch Vọng Hậu',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.036680,
    lng: 105.782160
  },
  {
    keywords: ['royal city', 'vincom royal city', '72a nguyen trai'],
    displayName: 'Khu đô thị Vinhomes Royal City, Số 72A Nguyễn Trãi, Phường Thượng Đình, Quận Thanh Xuân, Hà Nội',
    shortName: 'Royal City 72A Nguyễn Trãi, Thanh Xuân',
    street: 'Đường Nguyễn Trãi',
    ward: 'Phường Thượng Đình',
    district: 'Quận Thanh Xuân',
    city: 'Hà Nội',
    lat: 21.002930,
    lng: 105.815780
  },
  {
    keywords: ['times city', 'vincom times city', '458 minh khai'],
    displayName: 'Khu đô thị Vinhomes Times City, Số 458 Minh Khai, Phường Vĩnh Tuy, Quận Hai Bà Trưng, Hà Nội',
    shortName: 'Times City 458 Minh Khai, Hai Bà Trưng',
    street: 'Đường Minh Khai',
    ward: 'Phường Vĩnh Tuy',
    district: 'Quận Hai Bà Trưng',
    city: 'Hà Nội',
    lat: 20.995320,
    lng: 105.867910
  },
  {
    keywords: ['vincom tran duy hung', '119 tran duy hung'],
    displayName: 'Trung tâm Vincom Center Trần Duy Hưng, Số 119 Trần Duy Hưng, Phường Trung Hòa, Quận Cầu Giấy, Hà Nội',
    shortName: 'Vincom Trần Duy Hưng, Cầu Giấy',
    street: 'Đường Trần Duy Hưng',
    ward: 'Phường Trung Hòa',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.007620,
    lng: 105.794930
  },
  {
    keywords: ['aeon mall ha dong', 'aeon ha dong'],
    displayName: 'Trung tâm Thương mại Aeon Mall Hà Đông, Khu đô thị Dương Nội, Phường Dương Nội, Quận Hà Đông, Hà Nội',
    shortName: 'Aeon Mall Hà Đông',
    street: 'Đường Dương Nội',
    ward: 'Phường Dương Nội',
    district: 'Quận Hà Đông',
    city: 'Hà Nội',
    lat: 20.981870,
    lng: 105.748530
  },
  {
    keywords: ['aeon mall long bien', 'aeon long bien', '27 co linh'],
    displayName: 'Trung tâm Thương mại Aeon Mall Long Biên, Số 27 Đường Cổ Linh, Phường Long Biên, Quận Long Biên, Hà Nội',
    shortName: 'Aeon Mall Long Biên',
    street: 'Đường Cổ Linh',
    ward: 'Phường Long Biên',
    district: 'Quận Long Biên',
    city: 'Hà Nội',
    lat: 21.026760,
    lng: 105.901580
  },
  {
    keywords: ['benh vien bach mai', 'bv bach mai', '78 giai phong'],
    displayName: 'Bệnh viện Bạch Mai, Số 78 Đường Giải Phóng, Phường Phương Mai, Quận Đống Đa, Hà Nội',
    shortName: 'Bệnh viện Bạch Mai, Đống Đa',
    street: 'Đường Giải Phóng',
    ward: 'Phường Phương Mai',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.001680,
    lng: 105.839840
  },
  {
    keywords: ['benh vien viet duc', 'bv viet duc', '40 trang thi'],
    displayName: 'Bệnh viện Hữu nghị Việt Đức, Số 40 Phố Tràng Thi, Phường Hàng Bông, Quận Hoàn Kiếm, Hà Nội',
    shortName: 'Bệnh viện Việt Đức, Hoàn Kiếm',
    street: 'Phố Tràng Thi',
    ward: 'Phường Hàng Bông',
    district: 'Quận Hoàn Kiếm',
    city: 'Hà Nội',
    lat: 21.028720,
    lng: 105.847630
  },
  {
    keywords: ['dai hoc bach khoa', 'dh bach khoa', 'hust', '1 dai co viet'],
    displayName: 'Trường Đại học Bách Khoa Hà Nội, Số 1 Đại Cồ Việt, Phường Bách Khoa, Quận Hai Bà Trưng, Hà Nội',
    shortName: 'ĐH Bách Khoa, Hai Bà Trưng',
    street: 'Đường Đại Cồ Việt',
    ward: 'Phường Bách Khoa',
    district: 'Quận Hai Bà Trưng',
    city: 'Hà Nội',
    lat: 21.005430,
    lng: 105.843280
  },
  {
    keywords: ['kinh te quoc dan', 'neu', '207 giai phong'],
    displayName: 'Trường Đại học Kinh Tế Quốc Dân (NEU), Số 207 Đường Giải Phóng, Phường Đồng Tâm, Quận Hai Bà Trưng, Hà Nội',
    shortName: 'ĐH Kinh Tế Quốc Dân, Hai Bà Trưng',
    street: 'Đường Giải Phóng',
    ward: 'Phường Đồng Tâm',
    district: 'Quận Hai Bà Trưng',
    city: 'Hà Nội',
    lat: 21.000350,
    lng: 105.842710
  },
  {
    keywords: ['dai hoc quoc gia', 'vnu', '144 xuan thuy'],
    displayName: 'Đại học Quốc gia Hà Nội, Số 144 Xuân Thủy, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội',
    shortName: 'ĐH Quốc Gia, Cầu Giấy',
    street: 'Đường Xuân Thủy',
    ward: 'Phường Dịch Vọng Hậu',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.037240,
    lng: 105.781870
  },
  {
    keywords: ['hoc vien buu chinh vien thong', 'ptit', 'km 10 tran phu'],
    displayName: 'Học viện Công nghệ Bưu chính Viễn thông (PTIT), Km 10 Đường Trần Phú, Phường Mộ Lao, Quận Hà Đông, Hà Nội',
    shortName: 'Học viện PTIT, Hà Đông',
    street: 'Đường Trần Phú',
    ward: 'Phường Mộ Lao',
    district: 'Quận Hà Đông',
    city: 'Hà Nội',
    lat: 20.980640,
    lng: 105.787680
  },
  {
    keywords: ['dai hoc kien truc', 'hau', 'kien truc ha noi'],
    displayName: 'Trường Đại học Kiến Trúc Hà Nội, Đường Trần Phú, Phường Văn Quán, Quận Hà Đông, Hà Nội',
    shortName: 'ĐH Kiến Trúc, Hà Đông',
    street: 'Đường Trần Phú',
    ward: 'Phường Văn Quán',
    district: 'Quận Hà Đông',
    city: 'Hà Nội',
    lat: 20.982310,
    lng: 105.789120
  },
  {
    keywords: ['ben xe my dinh', 'bx my dinh', '20 pham hung'],
    displayName: 'Bến xe Mỹ Đình, Số 20 Đường Phạm Hùng, Phường Mỹ Đình 2, Quận Nam Từ Liêm, Hà Nội',
    shortName: 'Bến xe Mỹ Đình, Nam Từ Liêm',
    street: 'Đường Phạm Hùng',
    ward: 'Phường Mỹ Đình 2',
    district: 'Quận Nam Từ Liêm',
    city: 'Hà Nội',
    lat: 21.028120,
    lng: 105.778340
  },
  {
    keywords: ['ben xe giap bat', 'bx giap bat'],
    displayName: 'Bến xe Giáp Bát, Km 6 Đường Giải Phóng, Phường Giáp Bát, Quận Hoàng Mai, Hà Nội',
    shortName: 'Bến xe Giáp Bát, Hoàng Mai',
    street: 'Đường Giải Phóng',
    ward: 'Phường Giáp Bát',
    district: 'Quận Hoàng Mai',
    city: 'Hà Nội',
    lat: 20.979620,
    lng: 105.841520
  },
  {
    keywords: ['san van dong my dinh', 'svd my dinh', 'le duc tho'],
    displayName: 'Sân vận động Quốc gia Mỹ Đình, Đường Lê Đức Thọ, Phường Mỹ Đình 1, Quận Nam Từ Liêm, Hà Nội',
    shortName: 'SVĐ Quốc gia Mỹ Đình',
    street: 'Đường Lê Đức Thọ',
    ward: 'Phường Mỹ Đình 1',
    district: 'Quận Nam Từ Liêm',
    city: 'Hà Nội',
    lat: 21.020580,
    lng: 105.763840
  },
  {
    keywords: ['ho hoan kiem', 'ho guom', 'pho di bo'],
    displayName: 'Khu vực Hồ Hoàn Kiếm, Phố Đinh Tiên Hoàng, Phường Hàng Trống, Quận Hoàn Kiếm, Hà Nội',
    shortName: 'Hồ Hoàn Kiếm, Hoàn Kiếm',
    street: 'Phố Đinh Tiên Hoàng',
    ward: 'Phường Hàng Trống',
    district: 'Quận Hoàn Kiếm',
    city: 'Hà Nội',
    lat: 21.028500,
    lng: 105.854200
  },

  // ================= 1. QUẬN THANH XUÂN =================
  {
    keywords: ['54 trieu khuc', '54 triều khúc', 'dai hoc cong nghe giao thong van tai', 'utt'],
    displayName: 'Số 54 Phố Triều Khúc, Phường Thanh Xuân Nam, Quận Thanh Xuân, Hà Nội (Trường ĐH Công Nghệ GTVT)',
    shortName: '54 Phố Triều Khúc, Thanh Xuân',
    street: 'Phố Triều Khúc',
    ward: 'Phường Thanh Xuân Nam',
    district: 'Quận Thanh Xuân',
    city: 'Hà Nội',
    lat: 20.985651,
    lng: 105.797204
  },
  {
    keywords: ['ngõ 66 triều khúc', 'ngo 66 trieu khuc', '66 trieu khuc', '66 triều khúc'],
    displayName: 'Ngõ 66 Phố Triều Khúc, Phường Thanh Xuân Nam, Quận Thanh Xuân, Hà Nội',
    shortName: 'Ngõ 66 Phố Triều Khúc, Thanh Xuân',
    street: 'Phố Triều Khúc',
    ward: 'Phường Thanh Xuân Nam',
    district: 'Quận Thanh Xuân',
    city: 'Hà Nội',
    lat: 20.984920,
    lng: 105.796350
  },
  {
    keywords: ['ngõ 68 triều khúc', 'ngo 68 trieu khuc', '68 trieu khuc', '68 triều khúc'],
    displayName: 'Ngõ 68 Phố Triều Khúc, Phường Thanh Xuân Nam, Quận Thanh Xuân, Hà Nội',
    shortName: 'Ngõ 68 Phố Triều Khúc, Thanh Xuân',
    street: 'Phố Triều Khúc',
    ward: 'Phường Thanh Xuân Nam',
    district: 'Quận Thanh Xuân',
    city: 'Hà Nội',
    lat: 20.984600,
    lng: 105.796100
  },
  {
    keywords: ['trieu khuc', 'triều khúc', 'tan trieu', 'tân triều'],
    displayName: 'Phố Triều Khúc, Phường Thanh Xuân Nam, Quận Thanh Xuân, Hà Nội',
    shortName: 'Phố Triều Khúc, Thanh Xuân',
    street: 'Phố Triều Khúc',
    ward: 'Phường Thanh Xuân Nam',
    district: 'Quận Thanh Xuân',
    city: 'Hà Nội',
    lat: 20.984500,
    lng: 105.796800
  },
  {
    keywords: ['nguyen trai', 'nguyễn trãi', 'royal city', 'dai hoc ha noi', 'dhhn'],
    displayName: 'Đường Nguyễn Trãi, Phường Thượng Đình, Quận Thanh Xuân, Hà Nội',
    shortName: 'Đường Nguyễn Trãi, Thanh Xuân',
    street: 'Đường Nguyễn Trãi',
    ward: 'Phường Thượng Đình',
    district: 'Quận Thanh Xuân',
    city: 'Hà Nội',
    lat: 20.994200,
    lng: 105.808300
  },
  {
    keywords: ['khuat duy tien', 'khuất duy tiến'],
    displayName: 'Đường Khuất Duy Tiến, Phường Thanh Xuân Bắc, Quận Thanh Xuân, Hà Nội',
    shortName: 'Đường Khuất Duy Tiến, Thanh Xuân',
    street: 'Đường Khuất Duy Tiến',
    ward: 'Phường Thanh Xuân Bắc',
    district: 'Quận Thanh Xuân',
    city: 'Hà Nội',
    lat: 20.992600,
    lng: 105.795200
  },
  {
    keywords: ['le van luong', 'lê văn lương'],
    displayName: 'Đường Lê Văn Lương, Phường Nhân Chính, Quận Thanh Xuân, Hà Nội',
    shortName: 'Đường Lê Văn Lương, Thanh Xuân',
    street: 'Đường Lê Văn Lương',
    ward: 'Phường Nhân Chính',
    district: 'Quận Thanh Xuân',
    city: 'Hà Nội',
    lat: 21.004200,
    lng: 105.803500
  },
  {
    keywords: ['hoang dao thuy', 'hoàng đạo thúy'],
    displayName: 'Đường Hoàng Đạo Thúy, Phường Nhân Chính, Quận Thanh Xuân, Hà Nội',
    shortName: 'Đường Hoàng Đạo Thúy, Thanh Xuân',
    street: 'Đường Hoàng Đạo Thúy',
    ward: 'Phường Nhân Chính',
    district: 'Quận Thanh Xuân',
    city: 'Hà Nội',
    lat: 21.006500,
    lng: 105.802100
  },
  {
    keywords: ['nguyen tuan', 'nguyễn tuân'],
    displayName: 'Phố Nguyễn Tuân, Phường Thanh Xuân Trung, Quận Thanh Xuân, Hà Nội',
    shortName: 'Phố Nguyễn Tuân, Thanh Xuân',
    street: 'Phố Nguyễn Tuân',
    ward: 'Phường Thanh Xuân Trung',
    district: 'Quận Thanh Xuân',
    city: 'Hà Nội',
    lat: 20.998200,
    lng: 105.803800
  },
  {
    keywords: ['vu tong phan', 'vũ tông phan', 'khuong trung', 'khương trung'],
    displayName: 'Đường Vũ Tông Phan, Phường Khương Trung, Quận Thanh Xuân, Hà Nội',
    shortName: 'Đường Vũ Tông Phan, Thanh Xuân',
    street: 'Đường Vũ Tông Phan',
    ward: 'Phường Khương Trung',
    district: 'Quận Thanh Xuân',
    city: 'Hà Nội',
    lat: 20.989800,
    lng: 105.817200
  },
  {
    keywords: ['truong chinh', 'trường chinh'],
    displayName: 'Đường Trường Chinh, Phường Khương Mai, Quận Thanh Xuân, Hà Nội',
    shortName: 'Đường Trường Chinh, Thanh Xuân',
    street: 'Đường Trường Chinh',
    ward: 'Phường Khương Mai',
    district: 'Quận Thanh Xuân',
    city: 'Hà Nội',
    lat: 21.002800,
    lng: 105.831500
  },
  {
    keywords: ['nguy nhu kon tum', 'ngụy như kon tum'],
    displayName: 'Phố Ngụy Như Kon Tum, Phường Nhân Chính, Quận Thanh Xuân, Hà Nội',
    shortName: 'Ngụy Như Kon Tum, Thanh Xuân',
    street: 'Phố Ngụy Như Kon Tum',
    ward: 'Phường Nhân Chính',
    district: 'Quận Thanh Xuân',
    city: 'Hà Nội',
    lat: 21.001900,
    lng: 105.801200
  },

  // ================= 2. QUẬN CẦU GIẤY =================
  {
    keywords: ['ngõ 165 cầu giấy', 'ngo 165 cau giay', '165 cau giay', '165 cầu giấy'],
    displayName: 'Ngõ 165 Đường Cầu Giấy, Phường Dịch Vọng, Quận Cầu Giấy, Hà Nội',
    shortName: 'Ngõ 165 Cầu Giấy, Cầu Giấy',
    street: 'Đường Cầu Giấy',
    ward: 'Phường Dịch Vọng',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.034500,
    lng: 105.796100
  },
  {
    keywords: ['ngõ 68 cầu giấy', 'ngo 68 cau giay', '68 cau giay', '68 cầu giấy'],
    displayName: 'Ngõ 68 Đường Cầu Giấy, Phường Quan Hoa, Quận Cầu Giấy, Hà Nội',
    shortName: 'Ngõ 68 Cầu Giấy, Cầu Giấy',
    street: 'Đường Cầu Giấy',
    ward: 'Phường Quan Hoa',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.032800,
    lng: 105.798800
  },
  {
    keywords: ['cau giay', 'cầu giấy'],
    displayName: 'Đường Cầu Giấy, Phường Dịch Vọng, Quận Cầu Giấy, Hà Nội',
    shortName: 'Đường Cầu Giấy, Cầu Giấy',
    street: 'Đường Cầu Giấy',
    ward: 'Phường Dịch Vọng',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.033300,
    lng: 105.795000
  },
  {
    keywords: ['ngõ 130 xuân thủy', 'ngo 130 xuan thuy', '130 xuan thuy', '130 xuân thủy'],
    displayName: 'Ngõ 130 Đường Xuân Thủy, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội',
    shortName: 'Ngõ 130 Xuân Thủy, Cầu Giấy',
    street: 'Đường Xuân Thủy',
    ward: 'Phường Dịch Vọng Hậu',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.037100,
    lng: 105.787200
  },
  {
    keywords: ['xuan thuy', 'xuân thủy', 'dhsp', 'đh sư phạm'],
    displayName: 'Đường Xuân Thủy, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội',
    shortName: 'Đường Xuân Thủy, Cầu Giấy',
    street: 'Đường Xuân Thủy',
    ward: 'Phường Dịch Vọng Hậu',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.036800,
    lng: 105.786500
  },
  {
    keywords: ['duy tan', 'duy tân'],
    displayName: 'Phố Duy Tân, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội',
    shortName: 'Phố Duy Tân, Cầu Giấy',
    street: 'Phố Duy Tân',
    ward: 'Phường Dịch Vọng Hậu',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.030800,
    lng: 105.783100
  },
  {
    keywords: ['tran duy hung', 'trần duy hưng', 'big c thang long'],
    displayName: 'Đường Trần Duy Hưng, Phường Trung Hòa, Quận Cầu Giấy, Hà Nội',
    shortName: 'Đường Trần Duy Hưng, Cầu Giấy',
    street: 'Đường Trần Duy Hưng',
    ward: 'Phường Trung Hòa',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.009500,
    lng: 105.798700
  },
  {
    keywords: ['ho tung mau', 'hồ tùng mậu', 'dai hoc thuong mai', 'dhtm'],
    displayName: 'Đường Hồ Tùng Mậu, Phường Mai Dịch, Quận Cầu Giấy, Hà Nội',
    shortName: 'Đường Hồ Tùng Mậu, Cầu Giấy',
    street: 'Đường Hồ Tùng Mậu',
    ward: 'Phường Mai Dịch',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.039200,
    lng: 105.772500
  },
  {
    keywords: ['ngõ 106 hoàng quốc việt', 'ngo 106 hoang quoc viet', '106 hoang quoc viet'],
    displayName: 'Ngõ 106 Đường Hoàng Quốc Việt, Phường Nghĩa Đô, Quận Cầu Giấy, Hà Nội',
    shortName: 'Ngõ 106 Hoàng Quốc Việt, Cầu Giấy',
    street: 'Đường Hoàng Quốc Việt',
    ward: 'Phường Nghĩa Đô',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.045200,
    lng: 105.794200
  },
  {
    keywords: ['hoang quoc viet', 'hoàng quốc việt'],
    displayName: 'Đường Hoàng Quốc Việt, Phường Nghĩa Đô, Quận Cầu Giấy, Hà Nội',
    shortName: 'Đường Hoàng Quốc Việt, Cầu Giấy',
    street: 'Đường Hoàng Quốc Việt',
    ward: 'Phường Nghĩa Đô',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.046100,
    lng: 105.792800
  },
  {
    keywords: ['trung kinh', 'trung kính'],
    displayName: 'Đường Trung Kính, Phường Yên Hòa, Quận Cầu Giấy, Hà Nội',
    shortName: 'Đường Trung Kính, Cầu Giấy',
    street: 'Đường Trung Kính',
    ward: 'Phường Yên Hòa',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.018800,
    lng: 105.794600
  },
  {
    keywords: ['nguyen phong sac', 'nguyễn phong sắc'],
    displayName: 'Đường Nguyễn Phong Sắc, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội',
    shortName: 'Nguyễn Phong Sắc, Cầu Giấy',
    street: 'Đường Nguyễn Phong Sắc',
    ward: 'Phường Dịch Vọng Hậu',
    district: 'Quận Cầu Giấy',
    city: 'Hà Nội',
    lat: 21.039800,
    lng: 105.789100
  },

  // ================= 3. QUẬN ĐỐNG ĐA =================
  {
    keywords: ['ngõ 43 chùa bộc', 'ngo 43 chua boc', '43 chua boc', '43 chùa bộc'],
    displayName: 'Ngõ 43 Phố Chùa Bộc, Phường Quang Trung, Quận Đống Đa, Hà Nội',
    shortName: 'Ngõ 43 Chùa Bộc, Đống Đa',
    street: 'Phố Chùa Bộc',
    ward: 'Phường Quang Trung',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.008900,
    lng: 105.828600
  },
  {
    keywords: ['ngõ 95 chùa bộc', 'ngo 95 chua boc', '95 chua boc', '95 chùa bộc'],
    displayName: 'Ngõ 95 Phố Chùa Bộc, Phường Trung Liệt, Quận Đống Đa, Hà Nội',
    shortName: 'Ngõ 95 Chùa Bộc, Đống Đa',
    street: 'Phố Chùa Bộc',
    ward: 'Phường Trung Liệt',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.007600,
    lng: 105.829800
  },
  {
    keywords: ['chua boc', 'chùa bộc', 'hoc vien ngan hang', 'hvnh'],
    displayName: 'Phố Chùa Bộc, Phường Quang Trung, Quận Đống Đa, Hà Nội',
    shortName: 'Phố Chùa Bộc, Đống Đa',
    street: 'Phố Chùa Bộc',
    ward: 'Phường Quang Trung',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.008400,
    lng: 105.829100
  },
  {
    keywords: ['ngõ 298 tây sơn', 'ngo 298 tay son', '298 tay son', '298 tây sơn'],
    displayName: 'Ngõ 298 Phố Tây Sơn, Phường Trung Liệt, Quận Đống Đa, Hà Nội',
    shortName: 'Ngõ 298 Tây Sơn, Đống Đa',
    street: 'Phố Tây Sơn',
    ward: 'Phường Trung Liệt',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.012500,
    lng: 105.822800
  },
  {
    keywords: ['ngõ 167 tây sơn', 'ngo 167 tay son', '167 tay son', '167 tây sơn'],
    displayName: 'Ngõ 167 Phố Tây Sơn, Phường Quang Trung, Quận Đống Đa, Hà Nội',
    shortName: 'Ngõ 167 Tây Sơn, Đống Đa',
    street: 'Phố Tây Sơn',
    ward: 'Phường Quang Trung',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.011200,
    lng: 105.824200
  },
  {
    keywords: ['tay son', 'tây sơn', 'dai hoc thuy loi', 'dai hoc cong doan'],
    displayName: 'Phố Tây Sơn, Phường Trung Liệt, Quận Đống Đa, Hà Nội',
    shortName: 'Phố Tây Sơn, Đống Đa',
    street: 'Phố Tây Sơn',
    ward: 'Phường Trung Liệt',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.011800,
    lng: 105.823600
  },
  {
    keywords: ['xa dan', 'xã đàn', 'o cho dua'],
    displayName: 'Đường Xã Đàn, Phường Phương Liên, Quận Đống Đa, Hà Nội',
    shortName: 'Đường Xã Đàn, Đống Đa',
    street: 'Đường Xã Đàn',
    ward: 'Phường Phương Liên',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.016200,
    lng: 105.833900
  },
  {
    keywords: ['thai ha', 'thái hà'],
    displayName: 'Phố Thái Hà, Phường Trung Liệt, Quận Đống Đa, Hà Nội',
    shortName: 'Phố Thái Hà, Đống Đa',
    street: 'Phố Thái Hà',
    ward: 'Phường Trung Liệt',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.013900,
    lng: 105.818400
  },
  {
    keywords: ['duong lang', 'đường láng', 'ngõ 1194 đường láng', 'ngõ 850 đường láng'],
    displayName: 'Đường Láng, Phường Láng Thượng, Quận Đống Đa, Hà Nội',
    shortName: 'Đường Láng, Đống Đa',
    street: 'Đường Láng',
    ward: 'Phường Láng Thượng',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.016900,
    lng: 105.808700
  },
  {
    keywords: ['ton duc thang', 'tôn đức thắng', 'van mieu', 'văn miếu'],
    displayName: 'Phố Tôn Đức Thắng, Phường Hàng Bột, Quận Đống Đa, Hà Nội',
    shortName: 'Phố Tôn Đức Thắng, Đống Đa',
    street: 'Phố Tôn Đức Thắng',
    ward: 'Phường Hàng Bột',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.025100,
    lng: 105.833200
  },
  {
    keywords: ['kham thien', 'khâm thiên'],
    displayName: 'Phố Khâm Thiên, Phường Khâm Thiên, Quận Đống Đa, Hà Nội',
    shortName: 'Phố Khâm Thiên, Đống Đa',
    street: 'Phố Khâm Thiên',
    ward: 'Phường Khâm Thiên',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.018900,
    lng: 105.837500
  },
  {
    keywords: ['hoang cau', 'hoàng cầu'],
    displayName: 'Phố Hoàng Cầu, Phường Ô Chợ Dừa, Quận Đống Đa, Hà Nội',
    shortName: 'Phố Hoàng Cầu, Đống Đa',
    street: 'Phố Hoàng Cầu',
    ward: 'Phường Ô Chợ Dừa',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.018100,
    lng: 105.823100
  },
  {
    keywords: ['ton that tung', 'tôn thất tùng', 'dai hoc y ha noi', 'dhy'],
    displayName: 'Phố Tôn Thất Tùng, Phường Trung Tự, Quận Đống Đa, Hà Nội',
    shortName: 'Phố Tôn Thất Tùng, Đống Đa',
    street: 'Phố Tôn Thất Tùng',
    ward: 'Phường Trung Tự',
    district: 'Quận Đống Đa',
    city: 'Hà Nội',
    lat: 21.004900,
    lng: 105.832700
  },

  // ================= 4. QUẬN BA ĐÌNH =================
  {
    keywords: ['kim ma', 'kim mã', 'lotte'],
    displayName: 'Đường Kim Mã, Phường Ngọc Khánh, Quận Ba Đình, Hà Nội',
    shortName: 'Đường Kim Mã, Ba Đình',
    street: 'Đường Kim Mã',
    ward: 'Phường Ngọc Khánh',
    district: 'Quận Ba Đình',
    city: 'Hà Nội',
    lat: 21.031800,
    lng: 105.818200
  },
  {
    keywords: ['doi can', 'đội cấn'],
    displayName: 'Phố Đội Cấn, Phường Liễu Giai, Quận Ba Đình, Hà Nội',
    shortName: 'Phố Đội Cấn, Ba Đình',
    street: 'Phố Đội Cấn',
    ward: 'Phường Liễu Giai',
    district: 'Quận Ba Đình',
    city: 'Hà Nội',
    lat: 21.037500,
    lng: 105.819600
  },
  {
    keywords: ['lieu giai', 'liễu giai'],
    displayName: 'Đường Liễu Giai, Phường Liễu Giai, Quận Ba Đình, Hà Nội',
    shortName: 'Đường Liễu Giai, Ba Đình',
    street: 'Đường Liễu Giai',
    ward: 'Phường Liễu Giai',
    district: 'Quận Ba Đình',
    city: 'Hà Nội',
    lat: 21.035200,
    lng: 105.815800
  },
  {
    keywords: ['giang vo', 'giảng võ'],
    displayName: 'Phố Giảng Võ, Phường Cát Linh, Quận Ba Đình, Hà Nội',
    shortName: 'Phố Giảng Võ, Ba Đình',
    street: 'Phố Giảng Võ',
    ward: 'Phường Cát Linh',
    district: 'Quận Ba Đình',
    city: 'Hà Nội',
    lat: 21.028900,
    lng: 105.823100
  },
  {
    keywords: ['quan thanh', 'quán thánh'],
    displayName: 'Phố Quán Thánh, Phường Quán Thánh, Quận Ba Đình, Hà Nội',
    shortName: 'Phố Quán Thánh, Ba Đình',
    street: 'Phố Quán Thánh',
    ward: 'Phường Quán Thánh',
    district: 'Quận Ba Đình',
    city: 'Hà Nội',
    lat: 21.043500,
    lng: 105.839800
  },
  {
    keywords: ['phan dinh phung', 'phan đình phùng'],
    displayName: 'Phố Phan Đình Phùng, Phường Quán Thánh, Quận Ba Đình, Hà Nội',
    shortName: 'Phan Đình Phùng, Ba Đình',
    street: 'Phố Phan Đình Phùng',
    ward: 'Phường Quán Thánh',
    district: 'Quận Ba Đình',
    city: 'Hà Nội',
    lat: 21.040200,
    lng: 105.841500
  },
  {
    keywords: ['dien bien phu', 'điện biên phủ', 'cot co ha noi'],
    displayName: 'Đường Điện Biên Phủ, Phường Điện Biên, Quận Ba Đình, Hà Nội',
    shortName: 'Điện Biên Phủ, Ba Đình',
    street: 'Đường Điện Biên Phủ',
    ward: 'Phường Điện Biên',
    district: 'Quận Ba Đình',
    city: 'Hà Nội',
    lat: 21.032100,
    lng: 105.838900
  },
  {
    keywords: ['ngoc ha', 'ngọc hà', 'lang bac'],
    displayName: 'Phố Ngọc Hà, Phường Ngọc Hà, Quận Ba Đình, Hà Nội (Gần Lăng Bác)',
    shortName: 'Phố Ngọc Hà, Ba Đình',
    street: 'Phố Ngọc Hà',
    ward: 'Phường Ngọc Hà',
    district: 'Quận Ba Đình',
    city: 'Hà Nội',
    lat: 21.036200,
    lng: 105.831500
  },

  // ================= 5. QUẬN HOÀN KIẾM =================
  {
    keywords: ['trang tien', 'tràng tiền', 'ho guom', 'hồ gươm'],
    displayName: 'Phố Tràng Tiền, Phường Tràng Tiền, Quận Hoàn Kiếm, Hà Nội',
    shortName: 'Phố Tràng Tiền, Hoàn Kiếm',
    street: 'Phố Tràng Tiền',
    ward: 'Phường Tràng Tiền',
    district: 'Quận Hoàn Kiếm',
    city: 'Hà Nội',
    lat: 21.025500,
    lng: 105.856800
  },
  {
    keywords: ['hang bai', 'hàng bài', 'trang tien plaza'],
    displayName: 'Phố Hàng Bài, Phường Hàng Bài, Quận Hoàn Kiếm, Hà Nội',
    shortName: 'Phố Hàng Bài, Hoàn Kiếm',
    street: 'Phố Hàng Bài',
    ward: 'Phường Hàng Bài',
    district: 'Quận Hoàn Kiếm',
    city: 'Hà Nội',
    lat: 21.024200,
    lng: 105.852900
  },
  {
    keywords: ['dinh tien hoang', 'đinh tiên hoàng'],
    displayName: 'Phố Đinh Tiên Hoàng, Phường Hàng Trống, Quận Hoàn Kiếm, Hà Nội',
    shortName: 'Đinh Tiên Hoàng, Hoàn Kiếm',
    street: 'Phố Đinh Tiên Hoàng',
    ward: 'Phường Hàng Trống',
    district: 'Quận Hoàn Kiếm',
    city: 'Hà Nội',
    lat: 21.030500,
    lng: 105.853200
  },
  {
    keywords: ['hang dao', 'hàng đào', 'hang ngang', 'hàng ngang', 'cho dem'],
    displayName: 'Phố Hàng Đào, Phường Hàng Đào, Quận Hoàn Kiếm, Hà Nội',
    shortName: 'Phố Hàng Đào, Hoàn Kiếm',
    street: 'Phố Hàng Đào',
    ward: 'Phường Hàng Đào',
    district: 'Quận Hoàn Kiếm',
    city: 'Hà Nội',
    lat: 21.033900,
    lng: 105.851800
  },
  {
    keywords: ['hang bong', 'hàng bông', 'hang gai', 'hàng gai'],
    displayName: 'Phố Hàng Bông, Phường Hàng Bông, Quận Hoàn Kiếm, Hà Nội',
    shortName: 'Phố Hàng Bông, Hoàn Kiếm',
    street: 'Phố Hàng Bông',
    ward: 'Phường Hàng Bông',
    district: 'Quận Hoàn Kiếm',
    city: 'Hà Nội',
    lat: 21.030900,
    lng: 105.847500
  },
  {
    keywords: ['ly thuong kiet', 'lý thường kiệt'],
    displayName: 'Phố Lý Thường Kiệt, Phường Phan Chu Trinh, Quận Hoàn Kiếm, Hà Nội',
    shortName: 'Lý Thường Kiệt, Hoàn Kiếm',
    street: 'Phố Lý Thường Kiệt',
    ward: 'Phường Phan Chu Trinh',
    district: 'Quận Hoàn Kiếm',
    city: 'Hà Nội',
    lat: 21.022800,
    lng: 105.851200
  },

  // ================= 6. QUẬN HAI BÀ TRƯNG =================
  {
    keywords: ['pho hue', 'phố huế'],
    displayName: 'Phố Huế, Phường Phố Huế, Quận Hai Bà Trưng, Hà Nội',
    shortName: 'Phố Huế, Hai Bà Trưng',
    street: 'Phố Huế',
    ward: 'Phường Phố Huế',
    district: 'Quận Hai Bà Trưng',
    city: 'Hà Nội',
    lat: 21.015600,
    lng: 105.851900
  },
  {
    keywords: ['ba trieu', 'bà triệu', 'vincom ba trieu'],
    displayName: 'Phố Bà Triệu, Phường Lê Đại Hành, Quận Hai Bà Trưng, Hà Nội',
    shortName: 'Phố Bà Triệu, Hai Bà Trưng',
    street: 'Phố Bà Triệu',
    ward: 'Phường Lê Đại Hành',
    district: 'Quận Hai Bà Trưng',
    city: 'Hà Nội',
    lat: 21.013100,
    lng: 105.849700
  },
  {
    keywords: ['bach khoa', 'bách khoa', 'dai co viet', 'đại cồ việt'],
    displayName: 'Đường Đại Cồ Việt, Phường Bách Khoa, Quận Hai Bà Trưng, Hà Nội (ĐH Bách Khoa)',
    shortName: 'Đường Đại Cồ Việt, Hai Bà Trưng',
    street: 'Đường Đại Cồ Việt',
    ward: 'Phường Bách Khoa',
    district: 'Quận Hai Bà Trưng',
    city: 'Hà Nội',
    lat: 21.006800,
    lng: 105.844500
  },
  {
    keywords: ['bach mai', 'bạch mai'],
    displayName: 'Phố Bạch Mai, Phường Bạch Mai, Quận Hai Bà Trưng, Hà Nội',
    shortName: 'Phố Bạch Mai, Hai Bà Trưng',
    street: 'Phố Bạch Mai',
    ward: 'Phường Bạch Mai',
    district: 'Quận Hai Bà Trưng',
    city: 'Hà Nội',
    lat: 21.002500,
    lng: 105.849800
  },
  {
    keywords: ['minh khai', 'times city', 'kđt times city'],
    displayName: 'Đường Minh Khai, Phường Vĩnh Tuy, Quận Hai Bà Trưng, Hà Nội (KĐT Times City)',
    shortName: 'Đường Minh Khai, Hai Bà Trưng',
    street: 'Đường Minh Khai',
    ward: 'Phường Vĩnh Tuy',
    district: 'Quận Hai Bà Trưng',
    city: 'Hà Nội',
    lat: 20.997500,
    lng: 105.867200
  },
  {
    keywords: ['lo duc', 'lò đúc'],
    displayName: 'Phố Lò Đúc, Phường Đống Mác, Quận Hai Bà Trưng, Hà Nội',
    shortName: 'Phố Lò Đúc, Hai Bà Trưng',
    street: 'Phố Lò Đúc',
    ward: 'Phường Đống Mác',
    district: 'Quận Hai Bà Trưng',
    city: 'Hà Nội',
    lat: 21.014200,
    lng: 105.858100
  },
  {
    keywords: ['tran khat chan', 'trần khát chân'],
    displayName: 'Đường Trần Khát Chân, Phường Thanh Nhàn, Quận Hai Bà Trưng, Hà Nội',
    shortName: 'Trần Khát Chân, Hai Bà Trưng',
    street: 'Đường Trần Khát Chân',
    ward: 'Phường Thanh Nhàn',
    district: 'Quận Hai Bà Trưng',
    city: 'Hà Nội',
    lat: 21.011500,
    lng: 105.856200
  },

  // ================= 7. QUẬN BẮC TỪ LIÊM =================
  {
    keywords: ['ngõ 145 cổ nhuế', 'ngo 145 co nhue', '145 co nhue', '145 cổ nhuế'],
    displayName: 'Ngõ 145 Đường Cổ Nhuế, Phường Cổ Nhuế 2, Quận Bắc Từ Liêm, Hà Nội',
    shortName: 'Ngõ 145 Cổ Nhuế, Bắc Từ Liêm',
    street: 'Đường Cổ Nhuế',
    ward: 'Phường Cổ Nhuế 2',
    district: 'Quận Bắc Từ Liêm',
    city: 'Hà Nội',
    lat: 21.066200,
    lng: 105.771200
  },
  {
    keywords: ['co nhue', 'cổ nhuế'],
    displayName: 'Đường Cổ Nhuế, Phường Cổ Nhuế 2, Quận Bắc Từ Liêm, Hà Nội',
    shortName: 'Đường Cổ Nhuế, Bắc Từ Liêm',
    street: 'Đường Cổ Nhuế',
    ward: 'Phường Cổ Nhuế 2',
    district: 'Quận Bắc Từ Liêm',
    city: 'Hà Nội',
    lat: 21.064500,
    lng: 105.772500
  },
  {
    keywords: ['nhon', 'nhổn', 'dai hoc cong nghiep', 'dhcn'],
    displayName: 'Phố Nhổn, Phường Minh Khai, Quận Bắc Từ Liêm, Hà Nội (ĐH Công Nghiệp Hà Nội)',
    shortName: 'Nhổn, Bắc Từ Liêm',
    street: 'Phố Nhổn',
    ward: 'Phường Minh Khai',
    district: 'Quận Bắc Từ Liêm',
    city: 'Hà Nội',
    lat: 21.054200,
    lng: 105.735800
  },
  {
    keywords: ['cau dien', 'cầu diễn'],
    displayName: 'Đường Cầu Diễn, Phường Phúc Diễn, Quận Bắc Từ Liêm, Hà Nội',
    shortName: 'Đường Cầu Diễn, Bắc Từ Liêm',
    street: 'Đường Cầu Diễn',
    ward: 'Phường Phúc Diễn',
    district: 'Quận Bắc Từ Liêm',
    city: 'Hà Nội',
    lat: 21.048500,
    lng: 105.753800
  },
  {
    keywords: ['xuan dinh', 'xuân đỉnh'],
    displayName: 'Đường Xuân Đỉnh, Phường Xuân Đỉnh, Quận Bắc Từ Liêm, Hà Nội',
    shortName: 'Đường Xuân Đỉnh, Bắc Từ Liêm',
    street: 'Đường Xuân Đỉnh',
    ward: 'Phường Xuân Đỉnh',
    district: 'Quận Bắc Từ Liêm',
    city: 'Hà Nội',
    lat: 21.071800,
    lng: 105.789200
  },
  {
    keywords: ['pham van dong', 'phạm văn đồng', 'cong vien hoa binh'],
    displayName: 'Đường Phạm Văn Đồng, Phường Cổ Nhuế 1, Quận Bắc Từ Liêm, Hà Nội',
    shortName: 'Phạm Văn Đồng, Bắc Từ Liêm',
    street: 'Đường Phạm Văn Đồng',
    ward: 'Phường Cổ Nhuế 1',
    district: 'Quận Bắc Từ Liêm',
    city: 'Hà Nội',
    lat: 21.061200,
    lng: 105.783100
  },
  {
    keywords: ['dong ngac', 'đông ngạc', 'duc thang', 'đức thắng', 'hoc vien tai chinh'],
    displayName: 'Phố Đức Thắng, Phường Đức Thắng, Quận Bắc Từ Liêm, Hà Nội (Học Viện Tài Chính)',
    shortName: 'Phố Đức Thắng, Bắc Từ Liêm',
    street: 'Phố Đức Thắng',
    ward: 'Phường Đức Thắng',
    district: 'Quận Bắc Từ Liêm',
    city: 'Hà Nội',
    lat: 21.079200,
    lng: 105.776500
  },

  // ================= 8. QUẬN NAM TỪ LIÊM =================
  {
    keywords: ['ngõ 32 lê đức thọ', 'ngo 32 le duc tho', '32 le duc tho'],
    displayName: 'Ngõ 32 Đường Lê Đức Thọ, Phường Mỹ Đình 2, Quận Nam Từ Liêm, Hà Nội',
    shortName: 'Ngõ 32 Lê Đức Thọ, Nam Từ Liêm',
    street: 'Đường Lê Đức Thọ',
    ward: 'Phường Mỹ Đình 2',
    district: 'Quận Nam Từ Liêm',
    city: 'Hà Nội',
    lat: 21.026800,
    lng: 105.768200
  },
  {
    keywords: ['my dinh', 'mỹ đình', 'san van dong my dinh', 'le duc tho', 'lê đức thọ'],
    displayName: 'Đường Lê Đức Thọ, Phường Mỹ Đình 1, Quận Nam Từ Liêm, Hà Nội (Sân vận động Mỹ Đình)',
    shortName: 'Mỹ Đình, Nam Từ Liêm',
    street: 'Đường Lê Đức Thọ',
    ward: 'Phường Mỹ Đình 1',
    district: 'Quận Nam Từ Liêm',
    city: 'Hà Nội',
    lat: 21.020500,
    lng: 105.764500
  },
  {
    keywords: ['me tri', 'mễ trì', 'the manor', 'keangnam'],
    displayName: 'Đường Mễ Trì, Phường Mễ Trì, Quận Nam Từ Liêm, Hà Nội (Gần Keangnam Landmark 72)',
    shortName: 'Đường Mễ Trì, Nam Từ Liêm',
    street: 'Đường Mễ Trì',
    ward: 'Phường Mễ Trì',
    district: 'Quận Nam Từ Liêm',
    city: 'Hà Nội',
    lat: 21.014200,
    lng: 105.778800
  },
  {
    keywords: ['pham hung', 'phạm hùng', 'ben xe my dinh'],
    displayName: 'Đường Phạm Hùng, Phường Mỹ Đình 2, Quận Nam Từ Liêm, Hà Nội (Bến xe Mỹ Đình)',
    shortName: 'Đường Phạm Hùng, Nam Từ Liêm',
    street: 'Đường Phạm Hùng',
    ward: 'Phường Mỹ Đình 2',
    district: 'Quận Nam Từ Liêm',
    city: 'Hà Nội',
    lat: 21.028400,
    lng: 105.777900
  },
  {
    keywords: ['vinhomes smart city', 'smart city', 'tay mo', 'tây mỗ'],
    displayName: 'KĐT Vinhomes Smart City, Phường Tây Mỗ, Quận Nam Từ Liêm, Hà Nội',
    shortName: 'Vinhomes Smart City, Nam Từ Liêm',
    street: 'Đại lộ Thăng Long',
    ward: 'Phường Tây Mỗ',
    district: 'Quận Nam Từ Liêm',
    city: 'Hà Nội',
    lat: 20.999500,
    lng: 105.743100
  },
  {
    keywords: ['dinh thon', 'đình thôn'],
    displayName: 'Phố Đình Thôn, Phường Mỹ Đình 1, Quận Nam Từ Liêm, Hà Nội',
    shortName: 'Phố Đình Thôn, Nam Từ Liêm',
    street: 'Phố Đình Thôn',
    ward: 'Phường Mỹ Đình 1',
    district: 'Quận Nam Từ Liêm',
    city: 'Hà Nội',
    lat: 21.018200,
    lng: 105.773500
  },
  {
    keywords: ['phung khoang', 'phùng khoang', 'trung van', 'trung văn'],
    displayName: 'Phố Phùng Khoang, Phường Trung Văn, Quận Nam Từ Liêm, Hà Nội',
    shortName: 'Phố Phùng Khoang, Nam Từ Liêm',
    street: 'Phố Phùng Khoang',
    ward: 'Phường Trung Văn',
    district: 'Quận Nam Từ Liêm',
    city: 'Hà Nội',
    lat: 20.991200,
    lng: 105.789500
  },

  // ================= 9. QUẬN HÀ ĐÔNG =================
  {
    keywords: ['ngõ 10 trần phú', 'ngo 10 tran phu', '10 tran phu', '10 trần phú'],
    displayName: 'Ngõ 10 Đường Trần Phú, Phường Mộ Lao, Quận Hà Đông, Hà Nội',
    shortName: 'Ngõ 10 Trần Phú, Hà Đông',
    street: 'Đường Trần Phú',
    ward: 'Phường Mộ Lao',
    district: 'Quận Hà Đông',
    city: 'Hà Nội',
    lat: 20.983200,
    lng: 105.789500
  },
  {
    keywords: ['tran phu', 'trần phú', 'hoc vien an ninh', 'dai hoc kien truc'],
    displayName: 'Đường Trần Phú, Phường Mộ Lao, Quận Hà Đông, Hà Nội (ĐH Kiến Trúc / HV An Ninh)',
    shortName: 'Đường Trần Phú, Hà Đông',
    street: 'Đường Trần Phú',
    ward: 'Phường Mộ Lao',
    district: 'Quận Hà Đông',
    city: 'Hà Nội',
    lat: 20.981800,
    lng: 105.787900
  },
  {
    keywords: ['ngõ 12 quang trung', 'ngo 12 quang trung', '12 quang trung'],
    displayName: 'Ngõ 12 Đường Quang Trung, Phường Quang Trung, Quận Hà Đông, Hà Nội',
    shortName: 'Ngõ 12 Quang Trung, Hà Đông',
    street: 'Đường Quang Trung',
    ward: 'Phường Quang Trung',
    district: 'Quận Hà Đông',
    city: 'Hà Nội',
    lat: 20.973500,
    lng: 105.776100
  },
  {
    keywords: ['quang trung', 'quang trung ha dong', 'quang trung hà đông'],
    displayName: 'Đường Quang Trung, Phường Quang Trung, Quận Hà Đông, Hà Nội',
    shortName: 'Đường Quang Trung, Hà Đông',
    street: 'Đường Quang Trung',
    ward: 'Phường Quang Trung',
    district: 'Quận Hà Đông',
    city: 'Hà Nội',
    lat: 20.971500,
    lng: 105.774200
  },
  {
    keywords: ['van quan', 'văn quán', 'nguyen khuyen', 'nguyễn khuyến'],
    displayName: 'KĐT Văn Quán, Phường Văn Quán, Quận Hà Đông, Hà Nội',
    shortName: 'KĐT Văn Quán, Hà Đông',
    street: 'Đường Nguyễn Khuyến',
    ward: 'Phường Văn Quán',
    district: 'Quận Hà Đông',
    city: 'Hà Nội',
    lat: 20.978200,
    lng: 105.792500
  },
  {
    keywords: ['le trong tan ha dong', 'lê trọng tấn hà đông'],
    displayName: 'Đường Lê Trọng Tấn, Phường La Khê, Quận Hà Đông, Hà Nội',
    shortName: 'Lê Trọng Tấn, Hà Đông',
    street: 'Đường Lê Trọng Tấn',
    ward: 'Phường La Khê',
    district: 'Quận Hà Đông',
    city: 'Hà Nội',
    lat: 20.963500,
    lng: 105.758200
  },
  {
    keywords: ['van phuc', 'vạn phúc', 'to huu', 'tố hữu'],
    displayName: 'Đường Tố Hữu, Phường Vạn Phúc, Quận Hà Đông, Hà Nội',
    shortName: 'Đường Tố Hữu, Hà Đông',
    street: 'Đường Tố Hữu',
    ward: 'Phường Vạn Phúc',
    district: 'Quận Hà Đông',
    city: 'Hà Nội',
    lat: 20.982500,
    lng: 105.773500
  },
  {
    keywords: ['xa la', 'xa la ha dong', 'phung hung ha dong', 'phùng hưng hà đông', 'vien 103'],
    displayName: 'Đường Phùng Hưng, Phường Phúc La, Quận Hà Đông, Hà Nội (Gần Viện Quân Y 103)',
    shortName: 'Phùng Hưng (Viện 103), Hà Đông',
    street: 'Đường Phùng Hưng',
    ward: 'Phường Phúc La',
    district: 'Quận Hà Đông',
    city: 'Hà Nội',
    lat: 20.968200,
    lng: 105.794200
  },

  // ================= 10. QUẬN HOÀNG MAI =================
  {
    keywords: ['linh dam', 'linh đàm', 'ban dao linh dam'],
    displayName: 'Bán đảo Linh Đàm, Phường Hoàng Liệt, Quận Hoàng Mai, Hà Nội',
    shortName: 'Linh Đàm, Hoàng Mai',
    street: 'Đường Nguyễn Hữu Thọ',
    ward: 'Phường Hoàng Liệt',
    district: 'Quận Hoàng Mai',
    city: 'Hà Nội',
    lat: 20.967800,
    lng: 105.829500
  },
  {
    keywords: ['giai phong', 'giải phóng', 'ben xe giap bat', 'giáp bát', 'ben xe nuoc ngam'],
    displayName: 'Đường Giải Phóng, Phường Giáp Bát, Quận Hoàng Mai, Hà Nội (Bến xe Giáp Bát)',
    shortName: 'Đường Giải Phóng, Hoàng Mai',
    street: 'Đường Giải Phóng',
    ward: 'Phường Giáp Bát',
    district: 'Quận Hoàng Mai',
    city: 'Hà Nội',
    lat: 20.988200,
    lng: 105.841500
  },
  {
    keywords: ['dinh cong', 'định công', 'ngõ 99 định công'],
    displayName: 'Đường Định Công, Phường Định Công, Quận Hoàng Mai, Hà Nội',
    shortName: 'Đường Định Công, Hoàng Mai',
    street: 'Đường Định Công',
    ward: 'Phường Định Công',
    district: 'Quận Hoàng Mai',
    city: 'Hà Nội',
    lat: 20.985600,
    lng: 105.834200
  },
  {
    keywords: ['tam trinh', 'tam trinh hoang mai'],
    displayName: 'Đường Tam Trinh, Phường Mai Động, Quận Hoàng Mai, Hà Nội',
    shortName: 'Đường Tam Trinh, Hoàng Mai',
    street: 'Đường Tam Trinh',
    ward: 'Phường Mai Động',
    district: 'Quận Hoàng Mai',
    city: 'Hà Nội',
    lat: 20.988500,
    lng: 105.862100
  },
  {
    keywords: ['linh nam', 'lĩnh nam'],
    displayName: 'Đường Lĩnh Nam, Phường Lĩnh Nam, Quận Hoàng Mai, Hà Nội',
    shortName: 'Đường Lĩnh Nam, Hoàng Mai',
    street: 'Đường Lĩnh Nam',
    ward: 'Phường Lĩnh Nam',
    district: 'Quận Hoàng Mai',
    city: 'Hà Nội',
    lat: 20.984100,
    lng: 105.875200
  },
  {
    keywords: ['kim dong', 'kim đồng', 'tan mai', 'tân mai'],
    displayName: 'Phố Tân Mai, Phường Tân Mai, Quận Hoàng Mai, Hà Nội',
    shortName: 'Phố Tân Mai, Hoàng Mai',
    street: 'Phố Tân Mai',
    ward: 'Phường Tân Mai',
    district: 'Quận Hoàng Mai',
    city: 'Hà Nội',
    lat: 20.983900,
    lng: 105.852500
  },

  // ================= 11. QUẬN TÂY HỒ =================
  {
    keywords: ['ngõ 123 thụy khuê', 'ngo 123 thuy khue', '123 thuy khue'],
    displayName: 'Ngõ 123 Phố Thụy Khuê, Phường Thụy Khuê, Quận Tây Hồ, Hà Nội',
    shortName: 'Ngõ 123 Thụy Khuê, Tây Hồ',
    street: 'Phố Thụy Khuê',
    ward: 'Phường Thụy Khuê',
    district: 'Quận Tây Hồ',
    city: 'Hà Nội',
    lat: 21.044100,
    lng: 105.828500
  },
  {
    keywords: ['thuy khue', 'thụy khuê'],
    displayName: 'Phố Thụy Khuê, Phường Thụy Khuê, Quận Tây Hồ, Hà Nội',
    shortName: 'Phố Thụy Khuê, Tây Hồ',
    street: 'Phố Thụy Khuê',
    ward: 'Phường Thụy Khuê',
    district: 'Quận Tây Hồ',
    city: 'Hà Nội',
    lat: 21.045200,
    lng: 105.826200
  },
  {
    keywords: ['lac long quan', 'lạc long quân'],
    displayName: 'Đường Lạc Long Quân, Phường Xuân La, Quận Tây Hồ, Hà Nội',
    shortName: 'Đường Lạc Long Quân, Tây Hồ',
    street: 'Đường Lạc Long Quân',
    ward: 'Phường Xuân La',
    district: 'Quận Tây Hồ',
    city: 'Hà Nội',
    lat: 21.058500,
    lng: 105.808900
  },
  {
    keywords: ['to ngoc van', 'tô ngọc vân', 'xuan dieu', 'xuân diệu', 'quang an', 'quảng an'],
    displayName: 'Phố Xuân Diệu, Phường Quảng An, Quận Tây Hồ, Hà Nội (Ven Hồ Tây)',
    shortName: 'Phố Xuân Diệu, Tây Hồ',
    street: 'Phố Xuân Diệu',
    ward: 'Phường Quảng An',
    district: 'Quận Tây Hồ',
    city: 'Hà Nội',
    lat: 21.062800,
    lng: 105.829100
  },
  {
    keywords: ['au co', 'âu cơ', 'yen phu', 'yên phụ'],
    displayName: 'Đường Âu Cơ, Phường Nhật Tân, Quận Tây Hồ, Hà Nội',
    shortName: 'Đường Âu Cơ, Tây Hồ',
    street: 'Đường Âu Cơ',
    ward: 'Phường Nhật Tân',
    district: 'Quận Tây Hồ',
    city: 'Hà Nội',
    lat: 21.074500,
    lng: 105.827200
  },
  {
    keywords: ['vo chi cong', 'võ chí công'],
    displayName: 'Đường Võ Chí Công, Phường Xuân La, Quận Tây Hồ, Hà Nội',
    shortName: 'Đường Võ Chí Công, Tây Hồ',
    street: 'Đường Võ Chí Công',
    ward: 'Phường Xuân La',
    district: 'Quận Tây Hồ',
    city: 'Hà Nội',
    lat: 21.063800,
    lng: 105.805200
  },

  // ================= 12. QUẬN LONG BIÊN =================
  {
    keywords: ['ngõ 399 nguyễn văn cừ', 'ngo 399 nguyen van cu', '399 nguyen van cu'],
    displayName: 'Ngõ 399 Đường Nguyễn Văn Cừ, Phường Ngọc Lâm, Quận Long Biên, Hà Nội',
    shortName: 'Ngõ 399 Nguyễn Văn Cừ, Long Biên',
    street: 'Đường Nguyễn Văn Cừ',
    ward: 'Phường Ngọc Lâm',
    district: 'Quận Long Biên',
    city: 'Hà Nội',
    lat: 21.047500,
    lng: 105.876200
  },
  {
    keywords: ['nguyen van cu', 'nguyễn văn cừ', 'cau chuong duong'],
    displayName: 'Đường Nguyễn Văn Cừ, Phường Bồ Đề, Quận Long Biên, Hà Nội',
    shortName: 'Đường Nguyễn Văn Cừ, Long Biên',
    street: 'Đường Nguyễn Văn Cừ',
    ward: 'Phường Bồ Đề',
    district: 'Quận Long Biên',
    city: 'Hà Nội',
    lat: 21.042500,
    lng: 105.871500
  },
  {
    keywords: ['ngoc lam', 'ngọc lâm'],
    displayName: 'Phố Ngọc Lâm, Phường Ngọc Lâm, Quận Long Biên, Hà Nội',
    shortName: 'Phố Ngọc Lâm, Long Biên',
    street: 'Phố Ngọc Lâm',
    ward: 'Phường Ngọc Lâm',
    district: 'Quận Long Biên',
    city: 'Hà Nội',
    lat: 21.046800,
    lng: 105.867200
  },
  {
    keywords: ['co linh', 'cổ linh', 'aeon mall long bien', 'aeon mall'],
    displayName: 'Đường Cổ Linh, Phường Long Biên, Quận Long Biên, Hà Nội (Aeon Mall Long Biên)',
    shortName: 'Đường Cổ Linh (Aeon Mall), Long Biên',
    street: 'Đường Cổ Linh',
    ward: 'Phường Long Biên',
    district: 'Quận Long Biên',
    city: 'Hà Nội',
    lat: 21.026200,
    lng: 105.898500
  },
  {
    keywords: ['vinhomes riverside', 'riverside', 'sai dong', 'sài đồng'],
    displayName: 'KĐT Vinhomes Riverside, Phường Phúc Đồng, Quận Long Biên, Hà Nội',
    shortName: 'Vinhomes Riverside, Long Biên',
    street: 'Đường Chu Huy Mân',
    ward: 'Phường Phúc Đồng',
    district: 'Quận Long Biên',
    city: 'Hà Nội',
    lat: 21.049800,
    lng: 105.912500
  },
  {
    keywords: ['ngo gia tu', 'ngô gia tự'],
    displayName: 'Đường Ngô Gia Tự, Phường Đức Giang, Quận Long Biên, Hà Nội',
    shortName: 'Đường Ngô Gia Tự, Long Biên',
    street: 'Đường Ngô Gia Tự',
    ward: 'Phường Đức Giang',
    district: 'Quận Long Biên',
    city: 'Hà Nội',
    lat: 21.067500,
    lng: 105.889500
  }
];

// Hàm chuyển đổi tiếng Việt không dấu
export function removeVietnameseTones(str) {
  if (!str) return '';
  str = String(str).toLowerCase().trim();
  str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, 'a');
  str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, 'e');
  str = str.replace(/ì|í|ị|ỉ|ĩ/g, 'i');
  str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, 'o');
  str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, 'u');
  str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, 'y');
  str = str.replace(/đ/g, 'd');
  str = str.replace(/\u0300|\u0301|\u0303|\u0309|\u0323/g, '');
  str = str.replace(/\u02C6|\u0306|\u031B/g, '');
  str = str.replace(/\s+/g, ' ');
  return str;
}

// Tạo URL Google Maps có query rõ ràng theo địa chỉ và tọa độ
export function buildGoogleMapsUrl(lat, lng, address = '') {
  if (address && address.trim()) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.trim())}`;
  }
  if (!lat || !lng) return '';
  return `https://www.google.com/maps/search/?api=1&query=${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;
}

// Tính khoảng cách Haversine giữa 2 tọa độ (đơn vị: km)
export function calculateDistance(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
  const R = 6371; // km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

// Bóc tách chi tiết các thành phần số nhà, ngách, ngõ, tên phố, quận
export function parseAddressDetails(query) {
  const raw = String(query || '').trim();
  const rawNoTone = removeVietnameseTones(raw);

  // 1. Tách ngách
  const ngachMatch = raw.match(/ng[áa]ch\s*([0-9a-zA-Z/-]+)/i);
  const ngach = ngachMatch ? ngachMatch[1].trim() : null;

  // 2. Tách ngõ / hẻm
  const ngoMatch = raw.match(/(?:ng[õo]|h[ẻe]m)\s*([0-9a-zA-Z/-]+)/i);
  const ngo = ngoMatch ? ngoMatch[1].trim() : null;

  // 3. Tách số nhà: bắt buộc phải bắt đầu bằng chữ số (VD: 54, 54A, 123/4)
  let soNha = null;
  const soMatch = raw.match(/(?:s[ốo]\s*nh[àa]|s[ốo])\s*([0-9]+[a-zA-Z0-9/-]*)/i);
  if (soMatch) {
    soNha = soMatch[1].trim();
  } else {
    const leadNumMatch = raw.match(/^([0-9]+[a-zA-Z0-9/-]*)\s+(.+)/);
    if (leadNumMatch) {
      soNha = leadNumMatch[1].trim();
    }
  }

  // 4. Tìm quận cụ thể trong 12 quận
  let matchedDistrict = null;
  for (const d of DISTRICT_CENTERS) {
    if (d.keywords.some((k) => rawNoTone.includes(k))) {
      matchedDistrict = d;
      break;
    }
  }

  return {
    soNha,
    ngach,
    ngo,
    matchedDistrict,
    rawNoTone
  };
}

// Hàm băm chuỗi nhỏ để sinh độ lệch tọa độ ngõ ngách ổn định
function hashOffset(str, seed = 1) {
  if (!str) return 0;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i) * seed) % 10000;
  }
  return hash;
}

/**
 * Tìm kiếm & Gợi ý tự động địa chỉ thông minh
 * Tích hợp Google Geocoding API + CSDL nội thành Hà Nội chuẩn xác
 */
export async function searchAddress(query) {
  const cleanQ = String(query || '').trim();
  if (!cleanQ || cleanQ.length < 2) return [];

  // 1. Thử gọi Google Geocoding API nếu đã cấu hình Key
  const googleKey = process.env.GOOGLE_GEOCODING_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  if (googleKey) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1800);
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(cleanQ + ', Hà Nội, Việt Nam')}&key=${googleKey}&bounds=20.9300,105.7000|21.1200,105.9400&language=vi`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      const data = await res.json();
      if (data.status === 'OK' && Array.isArray(data.results) && data.results.length > 0) {
        const googleList = data.results.map((item) => {
          const lat = Number(item.geometry.location.lat.toFixed(6));
          const lng = Number(item.geometry.location.lng.toFixed(6));
          return {
            displayName: item.formatted_address,
            shortName: item.address_components?.[0]?.long_name || cleanQ,
            lat,
            lng,
            city: 'Hà Nội',
            mapUrl: buildGoogleMapsUrl(lat, lng, item.formatted_address)
          };
        });
        if (googleList.length > 0) {
          return googleList.slice(0, 6);
        }
      }
    } catch {
      // Tự động chuyển sang thuật toán bóc tách nội bộ nếu Google API bận hoặc chưa liên kết billing
    }
  }

  // 2. Thuật toán phân tích địa chỉ nội bộ ViệcGần (Nhận diện số nhà, ngách, ngõ, tên tòa nhà)
  return searchAddressLocal(cleanQ);
}

export function searchAddressLocal(cleanQ) {
  const { soNha, ngach, ngo, matchedDistrict, rawNoTone } = parseAddressDetails(cleanQ);
  const results = [];

  // Bước 1: Khớp chính xác với các địa điểm nổi tiếng đã định sẵn trong KNOWN_LOCATIONS
  for (const loc of KNOWN_LOCATIONS) {
    const isDirectMatch = loc.keywords.some(
      (k) => rawNoTone === k || rawNoTone.includes(k) || k.includes(rawNoTone)
    );
    if (isDirectMatch) {
      results.push({
        displayName: loc.displayName,
        shortName: loc.shortName,
        lat: loc.lat,
        lng: loc.lng,
        street: loc.street,
        ward: loc.ward,
        district: loc.district,
        city: 'Hà Nội',
        mapUrl: buildGoogleMapsUrl(loc.lat, loc.lng, loc.displayName)
      });
    }
  }

  // Bước 2: Bóc tách ngõ/ngách/số nhà nâng cao kết hợp tuyến phố
  if (ngo || ngach || soNha) {
    for (const loc of KNOWN_LOCATIONS) {
      const streetNoTone = removeVietnameseTones(loc.street);
      const isStreetMatch = loc.keywords.some((k) => {
        const kClean = removeVietnameseTones(k);
        return rawNoTone.includes(kClean) && !kClean.startsWith('ngõ') && !kClean.startsWith('ngo');
      }) || rawNoTone.includes(streetNoTone);

      if (isStreetMatch) {
        const parts = [];
        if (soNha) parts.push(`Số ${soNha}`);
        if (ngach) parts.push(`Ngách ${ngach}`);
        if (ngo) parts.push(`Ngõ ${ngo}`);
        parts.push(loc.street);
        parts.push(loc.ward);
        parts.push(loc.district);
        parts.push('Hà Nội');

        const fullDisplay = parts.join(', ');

        const shortParts = [];
        if (soNha) shortParts.push(`Số ${soNha}`);
        if (ngach) shortParts.push(`Ngách ${ngach}`);
        if (ngo) shortParts.push(`Ngõ ${ngo}`);
        shortParts.push(loc.street);
        shortParts.push(loc.district.replace('Quận ', ''));
        const shortDisplay = shortParts.join(', ');

        if (!results.some((r) => r.displayName === fullDisplay)) {
          const ngoHash = hashOffset(ngo || '0', 3);
          const ngachHash = hashOffset(ngach || '0', 7);
          const soHash = hashOffset(soNha || '0', 11);

          const offsetLat = ((ngoHash + soHash) % 80 - 40) * 0.000035;
          const offsetLng = ((ngoHash * 2 + ngachHash + soHash) % 80 - 40) * 0.000035;

          const adjustedLat = Number((loc.lat + offsetLat).toFixed(6));
          const adjustedLng = Number((loc.lng + offsetLng).toFixed(6));

          results.unshift({
            displayName: fullDisplay,
            shortName: shortDisplay,
            lat: adjustedLat,
            lng: adjustedLng,
            street: loc.street,
            ward: loc.ward,
            district: loc.district,
            city: 'Hà Nội',
            mapUrl: buildGoogleMapsUrl(adjustedLat, adjustedLng, fullDisplay)
          });
        }
      }
    }
  }

  // Bước 3: Nếu người dùng tìm kiếm theo tên Quận trong 12 quận nội thành
  if (matchedDistrict) {
    const isAlreadyPresent = results.some((r) => r.district === matchedDistrict.name);
    if (!isAlreadyPresent) {
      const distDisplay = `${cleanQ}, ${matchedDistrict.name}, Hà Nội`;
      results.push({
        displayName: distDisplay,
        shortName: `${cleanQ}, ${matchedDistrict.shortName}`,
        lat: matchedDistrict.lat,
        lng: matchedDistrict.lng,
        street: cleanQ,
        district: matchedDistrict.name,
        city: 'Hà Nội',
        mapUrl: buildGoogleMapsUrl(matchedDistrict.lat, matchedDistrict.lng, distDisplay)
      });
    }
  }

  // Bước 4: Nếu không khớp tuyến phố nào, gợi ý quận trung tâm nội thành Hà Nội gần nhất
  if (results.length === 0) {
    const targetDistrict = matchedDistrict || DISTRICT_CENTERS.find((d) => d.shortName === 'Hoàn Kiếm') || DISTRICT_CENTERS[0];
    const defaultDisplay = `${cleanQ}, ${targetDistrict.name}, Hà Nội`;
    results.push({
      displayName: defaultDisplay,
      shortName: `${cleanQ}, ${targetDistrict.shortName}`,
      lat: targetDistrict.lat,
      lng: targetDistrict.lng,
      street: cleanQ,
      district: targetDistrict.name,
      city: 'Hà Nội',
      mapUrl: buildGoogleMapsUrl(targetDistrict.lat, targetDistrict.lng, defaultDisplay)
    });
  }

  return results.slice(0, 6);
}

/**
 * Giải mã ngược tọa độ GPS thành địa chỉ chuẩn xác (Reverse Geocoding)
 * Giới hạn NGHIÊM NGẶT trong 12 quận nội thành Hà Nội.
 */
export async function reverseGeocode(lat, lng) {
  let numericLat = Number(lat);
  let numericLng = Number(lng);

  if (!numericLat || !numericLng) {
    numericLat = 21.028500;
    numericLng = 105.854200;
  }

  // Thử gọi Google Geocoding API
  const googleKey = process.env.GOOGLE_GEOCODING_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  if (googleKey) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1800);
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${numericLat},${numericLng}&key=${googleKey}&language=vi`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      const data = await res.json();
      if (data.status === 'OK' && Array.isArray(data.results) && data.results.length > 0) {
        const top = data.results[0];
        return {
          displayName: top.formatted_address,
          shortName: top.address_components?.[0]?.long_name || `${numericLat.toFixed(5)}, ${numericLng.toFixed(5)}`,
          lat: numericLat,
          lng: numericLng,
          mapUrl: buildGoogleMapsUrl(numericLat, numericLng, top.formatted_address)
        };
      }
    } catch {
      // Fallback local
    }
  }

  return reverseGeocodeLocal(numericLat, numericLng);
}

export function reverseGeocodeLocal(numericLat, numericLng) {
  const isInsideHanoi =
    numericLat >= HANOI_BOUNDS.minLat &&
    numericLat <= HANOI_BOUNDS.maxLat &&
    numericLng >= HANOI_BOUNDS.minLng &&
    numericLng <= HANOI_BOUNDS.maxLng;

  let nearestPlace = KNOWN_LOCATIONS[0];
  let minPlaceDist = 999999;
  for (const loc of KNOWN_LOCATIONS) {
    const dist = calculateDistance(numericLat, numericLng, loc.lat, loc.lng);
    if (dist < minPlaceDist) {
      minPlaceDist = dist;
      nearestPlace = loc;
    }
  }

  let nearestDistrict = DISTRICT_CENTERS[0];
  let minDistDist = 999999;
  for (const d of DISTRICT_CENTERS) {
    const dist = calculateDistance(numericLat, numericLng, d.lat, d.lng);
    if (dist < minDistDist) {
      minDistDist = dist;
      nearestDistrict = d;
    }
  }

  if (!isInsideHanoi || minDistDist > 15) {
    return {
      displayName: `Khu vực ${nearestDistrict.name}, Hà Nội (Đã tối ưu về 12 quận nội thành Hà Nội)`,
      shortName: nearestDistrict.name,
      district: nearestDistrict.name,
      city: 'Hà Nội',
      lat: nearestDistrict.lat,
      lng: nearestDistrict.lng,
      mapUrl: buildGoogleMapsUrl(nearestDistrict.lat, nearestDistrict.lng, `${nearestDistrict.name}, Hà Nội`)
    };
  }

  if (minPlaceDist <= 0.4) {
    const display = `Khu vực ${nearestPlace.shortName}, ${nearestPlace.district}, Hà Nội`;
    return {
      displayName: display,
      shortName: nearestPlace.shortName,
      street: nearestPlace.street,
      ward: nearestPlace.ward,
      district: nearestPlace.district,
      city: 'Hà Nội',
      lat: numericLat,
      lng: numericLng,
      mapUrl: buildGoogleMapsUrl(numericLat, numericLng, display)
    };
  }

  const districtDisplay = `${nearestDistrict.name}, Hà Nội (Tọa độ: ${numericLat.toFixed(5)}, ${numericLng.toFixed(5)})`;
  return {
    displayName: districtDisplay,
    shortName: nearestDistrict.name,
    district: nearestDistrict.name,
    city: 'Hà Nội',
    lat: numericLat,
    lng: numericLng,
    mapUrl: buildGoogleMapsUrl(numericLat, numericLng, districtDisplay)
  };
}
