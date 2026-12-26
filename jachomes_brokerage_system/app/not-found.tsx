import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found-page">
      <span className="eyebrow">JAC HOMES REALTY</span>
      <h1>We can’t find that page.</h1>
      <p>The link may have changed. You can return to the property starting page.</p>
      <Link className="btn btn-success" href="/">
        Back to home
      </Link>
    </main>
  );
}
