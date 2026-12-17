import { Link, useNavigate } from "react-router-dom";

export default function PageNotFound() {
  const navigate = useNavigate();

  return (
    <div className="wrap flex flex-1 flex-col justify-center py-20">
      <h1 className="text-4xl font-bold md:text-5xl">
        There's no page at this address
      </h1>
      <p className="mt-4 max-w-prose text-lg text-muted">
        The link may be old, or the address may have a typo.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/" className="btn btn-primary">
          Go to the home page
        </Link>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="btn btn-secondary"
        >
          Go back
        </button>
      </div>
    </div>
  );
}
