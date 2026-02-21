export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        <h1 className="text-2xl font-bold text-gray-900 text-center mb-1">{title}</h1>
        {subtitle && <p className="text-gray-500 text-center mb-6">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}
