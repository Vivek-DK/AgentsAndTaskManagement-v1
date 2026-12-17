import { DragEvent, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LuFileSpreadsheet, LuUpload } from "react-icons/lu";
import { ApiError, getErrorMessage } from "../../api/axios";
import { UploadProblems, UploadResult, uploadTasks } from "../../api/taskApi";
import { Alert, Spinner } from "../../components/ui";
import { useAdminData } from "../../context/AdminDataContext";
import { plural } from "../../lib/text";

const EXTENSIONS = [".csv", ".xlsx", ".xls"];
const MAX_SIZE = 5 * 1024 * 1024;

const SAMPLE =
  "data:text/csv;charset=utf-8," +
  encodeURIComponent(
    "FirstName,Phone,Notes\nRahul,9876543210,Follow up on the product demo\nSneha,9876543211,Asked for premium plan pricing\n"
  );

export default function UploadPage() {
  const { agents, refresh } = useAdminData();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const [error, setError] = useState("");
  const [problems, setProblems] = useState<UploadProblems | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);

  const choose = (next: File | undefined) => {
    // lets the same file be picked again after it has been fixed
    if (inputRef.current) inputRef.current.value = "";
    if (!next || uploading) return;

    setError("");
    setProblems(null);
    setResult(null);
    setFile(null);

    if (!EXTENSIONS.some((ext) => next.name.toLowerCase().endsWith(ext))) {
      setError("That file type isn't supported. Use a CSV, XLSX or XLS file.");
      return;
    }
    if (next.size > MAX_SIZE) {
      setError("That file is over 5 MB. Split it into smaller files.");
      return;
    }
    setFile(next);
  };

  const drag = (over: boolean) => (e: DragEvent) => {
    e.preventDefault();
    setDragging(over);
  };

  const upload = async (skipInvalid: boolean) => {
    if (!file || uploading) return;
    setUploading(true);
    setProgress(0);
    setError("");
    setProblems(null);

    try {
      const done = await uploadTasks(file, skipInvalid, setProgress);
      await refresh(["agents", "tasks"]);
      setResult(done);
      setFile(null);
    } catch (err) {
      if (err instanceof ApiError && err.data?.rowErrors) {
        setProblems(err.data);
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setUploading(false);
    }
  };

  const noAgents = agents?.length === 0;

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Upload a list</h1>
      <p className="mt-1 mb-6 text-muted">
        Each row becomes a task, shared equally between{" "}
        {agents?.length ? plural(agents.length, "agent") : "your agents"}.
      </p>

      {noAgents && (
        <div className="mb-6">
          <Alert
            tone="info"
            action={
              <Link to="/admin/agents" className="btn btn-secondary">
                Go to agents
              </Link>
            }
          >
            Add an agent first, so the tasks have somewhere to go.
          </Alert>
        </div>
      )}

      {result && (
        <div className="mb-6">
          <Alert
            tone="success"
            action={
              <Link to="/admin/tasks" className="btn btn-secondary">
                View tasks
              </Link>
            }
          >
            {plural(result.totalTasks, "task")} shared between your agents.
            {result.skipped > 0 &&
              ` ${plural(result.skipped, "row")} skipped.`}
          </Alert>
        </div>
      )}

      <label
        onDragEnter={drag(true)}
        onDragOver={drag(true)}
        onDragLeave={drag(false)}
        onDrop={(e) => {
          drag(false)(e);
          choose(e.dataTransfer.files?.[0]);
        }}
        className={`flex min-h-48 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors duration-150 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-petrol ${
          dragging
            ? "border-petrol bg-mist"
            : "border-line bg-white hover:border-muted"
        }`}
      >
        {file ? (
          <>
            <LuFileSpreadsheet className="mb-2 size-7 text-petrol" aria-hidden="true" />
            <span className="max-w-full truncate font-semibold">{file.name}</span>
            <span className="text-sm text-muted">
              {Math.max(1, Math.round(file.size / 1024))} KB. Click to choose a
              different file.
            </span>
          </>
        ) : (
          <>
            <LuUpload className="mb-2 size-7 text-petrol" aria-hidden="true" />
            <span className="font-semibold">
              Drop a file here, or click to choose one
            </span>
            <span className="text-sm text-muted">
              CSV, XLSX or XLS, up to 5 MB
            </span>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={EXTENSIONS.join(",")}
          disabled={uploading}
          className="sr-only"
          onChange={(e) => choose(e.target.files?.[0])}
        />
      </label>

      {error && (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      {problems ? (
        <section className="mt-6" aria-labelledby="problems">
          <h2 id="problems" className="text-xl font-bold">
            {plural(problems.errorCount, "row")} can't be imported
          </h2>
          <p className="mt-1 text-muted">
            Nothing has been added yet. Fix these rows and choose the file
            again
            {problems.validCount > 0 && ", or import only the good rows"}.
          </p>
          <div className="mt-4 max-h-80 overflow-y-auto rounded-lg border border-line bg-white">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Row</th>
                  <th scope="col">Name</th>
                  <th scope="col">Problem</th>
                </tr>
              </thead>
              <tbody>
                {problems.rowErrors.map((r) => (
                  <tr key={r.row}>
                    <td className="font-semibold tabular-nums">
                      <span className="md:hidden">Row </span>
                      {r.row}
                    </td>
                    <td>{r.name}</td>
                    <td className="text-danger">{r.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {problems.errorCount > problems.rowErrors.length && (
            <p className="mt-2 text-sm text-muted">
              Showing the first {problems.rowErrors.length}.
            </p>
          )}
          {problems.validCount > 0 && (
            <button
              type="button"
              onClick={() => upload(true)}
              className="btn btn-primary mt-4"
            >
              Import {plural(problems.validCount, "good row")}
            </button>
          )}
        </section>
      ) : (
        <button
          type="button"
          onClick={() => upload(false)}
          disabled={!file || uploading || noAgents}
          className="btn btn-primary mt-4 max-sm:w-full"
        >
          {uploading && <Spinner />}
          {uploading
            ? progress < 100
              ? `Uploading ${progress}%`
              : "Sharing tasks"
            : "Upload and share"}
        </button>
      )}

      <section className="mt-12 border-t border-line pt-6">
        <h2 className="text-xl font-bold">What the file needs</h2>
        <p className="mt-1 text-muted">
          These three column names in the first row. Phone numbers must have 10
          digits.
        </p>
        <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-mist">
              <tr>
                {["FirstName", "Phone", "Notes"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-2 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-4 py-2">Rahul</td>
                <td className="px-4 py-2 tabular-nums">9876543210</td>
                <td className="px-4 py-2">Follow up on the product demo</td>
              </tr>
            </tbody>
          </table>
        </div>
        <a
          href={SAMPLE}
          download="sample-contacts.csv"
          className="mt-4 inline-block font-semibold text-petrol underline decoration-line underline-offset-4 hover:decoration-petrol"
        >
          Download a sample file
        </a>
      </section>
    </div>
  );
}
