import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display text-h1 font-semibold">Halaman tidak ditemukan</h1>
      <Link to="/" className="text-body-sm text-primary">
        Kembali ke Home
      </Link>
    </div>
  );
}
