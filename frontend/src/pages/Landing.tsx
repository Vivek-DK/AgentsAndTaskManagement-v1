import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Footer from "../components/Footer";
import ShareDemo from "../components/ShareDemo";

const steps = [
  {
    title: "Upload the list",
    text: "Use a CSV or Excel file with FirstName, Phone and Notes columns. Every row is checked first, and any problem is shown with its row number.",
  },
  {
    title: "It shares itself out",
    text: "Every upload is split equally, to within one task. A new agent gets a share of the contacts nobody has called yet, and a leaving agent's tasks go to the others.",
  },
  {
    title: "Agents start calling",
    text: "An agent logs in and sees only their own contacts, with notes, phone numbers they can tap to call, and a status to mark who is called or done.",
  },
];

export default function Landing() {
  const { token, role, clearNotice } = useAuth();

  useEffect(() => clearNotice(), [clearNotice]);

  return (
    <>
      <section className="wrap pt-14 pb-16 md:pt-20">
        <div className="mb-12 grid items-end gap-x-16 gap-y-6 md:grid-cols-[7fr_5fr]">
          <h1 className="text-4xl leading-[1.08] font-bold md:text-6xl">
            Upload a contact list. Every agent gets a fair share.
          </h1>
          <div>
            <p className="max-w-prose text-lg text-muted">
              No more splitting spreadsheets by hand. Try it below with ten
              contacts and four agents.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {token && role ? (
                <Link to={`/${role}`} className="btn btn-primary">
                  Open your dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login/admin" className="btn btn-primary">
                    Log in as admin
                  </Link>
                  <Link to="/login/agent" className="btn btn-secondary">
                    Log in as agent
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        <ShareDemo />
      </section>

      <section className="flex-1 bg-mist py-16 md:py-20">
        <div className="wrap">
          <h2 className="text-3xl font-bold">
            From spreadsheet to first call
          </h2>
          <ol className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-3">
            {steps.map(({ title, text }, i) => (
              <li key={title} className="border-t-2 border-petrol pt-4">
                <h3 className="text-xl font-semibold">
                  {i + 1}. {title}
                </h3>
                <p className="mt-2 text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Footer />
    </>
  );
}
