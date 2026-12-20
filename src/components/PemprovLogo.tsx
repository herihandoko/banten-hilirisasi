export function PemprovLogo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Lambang Dashboard Hilirisasi Provinsi Banten"
    >
      <path
        d="M20 3L6 8.5V19.5C6 28.1 12.1 34.9 20 37.5C27.9 34.9 34 28.1 34 19.5V8.5L20 3Z"
        fill="#0F2942"
        stroke="#10B981"
        strokeWidth="2"
      />
      <path
        d="M20 7.5L10.5 11.2V19.3C10.5 25.7 14.6 30.8 20 32.9C25.4 30.8 29.5 25.7 29.5 19.3V11.2L20 7.5Z"
        fill="#13385A"
      />
      {/* Padi / daun melambangkan ketahanan pangan & hilirisasi */}
      <path
        d="M20 12V27.5"
        stroke="#FBBF24"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M20 15.5C17.5 15.2 15.5 13.7 15 11.8C17.1 12 19.1 13.3 20 15.5Z"
        fill="#34D399"
      />
      <path
        d="M20 15.5C22.5 15.2 24.5 13.7 25 11.8C22.9 12 20.9 13.3 20 15.5Z"
        fill="#34D399"
      />
      <path
        d="M20 20C17.2 19.7 15 18 14.4 15.8C16.8 16.1 19 17.5 20 20Z"
        fill="#10B981"
      />
      <path
        d="M20 20C22.8 19.7 25 18 25.6 15.8C23.2 16.1 21 17.5 20 20Z"
        fill="#10B981"
      />
      <path
        d="M14.5 24.8C16.2 26.2 18 27 20 27.5C22 27 23.8 26.2 25.5 24.8"
        stroke="#FBBF24"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
