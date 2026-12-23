import React from 'react';

export function Icon({ name, size = 18, style, className, ...rest }) {
  const paths = {
    search: 'M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm6-2 4 4',
    map: 'M9 18 3 21V6l6-3 6 3 6-3v15l-6 3-6-3Zm0-15v15m6-12v15',
    brief: 'M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-13 4h18M3 7h18v13H3V7Z',
    user: 'M20 21a8 8 0 0 0-16 0m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
    heart: 'm20 12-8 8-8-8a5 5 0 0 1 8-6 5 5 0 0 1 8 6Z',
    star: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3Z',
    bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 13h6',
    message: 'M21 11.5a8 8 0 0 1-8.5 8 9.7 9.7 0 0 1-4-.8L3 20l1.5-4A8 8 0 1 1 21 11.5Z',
    check: 'm5 12 4 4L19 6',
    arrow: 'M5 12h14m-6-6 6 6-6 6',
    plus: 'M12 5v14m-7-7h14',
    filter: 'M4 6h16M7 12h10m-7 6h4',
    shield: 'M12 3 20 7v5c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V7l8-4Z',
    menu: 'M4 6h16M4 12h16M4 18h16',
    close: 'M6 6l12 12M18 6 6 18',
    home: 'M3 10.5 12 3l9 7.5V21H3v-10.5Z',
    clock: 'M12 7v5l3 2',
    calendar: 'M8 2v4m8-2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
    sliders: 'M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M1 14h6m2-6h6m2 8h6',
    refresh: 'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5',
    logout: 'M10 17l5-5-5-5m5 5H3m13-7h3v14h-3'
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      className={className}
      {...rest}
    >
      <path d={paths[name] || paths.check} />
    </svg>
  );
}

export default Icon;
