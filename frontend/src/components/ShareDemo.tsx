import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { distribute, Owners, rebalance } from "../lib/distribute";
import { plural } from "../lib/text";

const AGENTS = ["Asha", "Ravi", "Meera", "John"];

const CONTACTS = [
  ["Rahul", "98765 43210"],
  ["Sneha", "98765 43211"],
  ["Arjun", "98765 43212"],
  ["Priya", "98765 43213"],
  ["Kiran", "98765 43214"],
  ["Anita", "98765 43215"],
  ["Vikram", "98765 43218"],
  ["Divya", "98765 43219"],
  ["Sandeep", "98765 43220"],
  ["Pooja", "98765 43221"],
].map(([name, phone]) => ({ name, phone }));

const describe = (owners: Owners, agents: string[]) => {
  const counts = agents.map(
    (a) => Object.values(owners).filter((owner) => owner === a).length
  );
  const low = Math.min(...counts);
  const high = Math.max(...counts);
  return `${plural(CONTACTS.length, "contact")}, ${plural(counts.length, "agent")}: ${
    low === high ? low : `${low} or ${high}`
  } each.`;
};

// A working model of the product: rows leave the sheet and land with an agent.
export default function ShareDemo() {
  const [active, setActive] = useState(AGENTS);
  const [owners, setOwners] = useState<Owners | null>(null);
  const [error, setError] = useState("");

  const boardRef = useRef<HTMLDivElement>(null);
  const places = useRef(new Map<string, { x: number; y: number }>());

  // The one thing that moves on its own: share the list shortly after load.
  useEffect(() => {
    const timer = setTimeout(
      () =>
        setOwners(
          (prev) =>
            prev ??
            distribute(
              CONTACTS.map((c) => c.name),
              AGENTS
            )
        ),
      900
    );
    return () => clearTimeout(timer);
  }, []);

  // Slide each contact from where it was (a sheet row, or another agent).
  useLayoutEffect(() => {
    const board = boardRef.current;
    if (!board) return;

    const origin = board.getBoundingClientRect();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const placeOf = (el: Element) => {
      const box = el.getBoundingClientRect();
      return { x: box.left - origin.left, y: box.top - origin.top };
    };

    const rows = new Map<string, { x: number; y: number }>();
    board
      .querySelectorAll<HTMLElement>("[data-row]")
      .forEach((el) => rows.set(el.dataset.row!, placeOf(el)));

    const next = new Map<string, { x: number; y: number }>();
    board.querySelectorAll<HTMLElement>("[data-chip]").forEach((el, i) => {
      el.getAnimations().forEach((a) => a.cancel());
      const name = el.dataset.chip!;
      const to = placeOf(el);
      const from = places.current.get(name);
      const start = from || rows.get(name)!;
      next.set(name, to);

      if (still || (start.x === to.x && start.y === to.y)) return;
      el.animate(
        [
          { transform: `translate(${start.x - to.x}px, ${start.y - to.y}px)` },
          { transform: "none" },
        ],
        {
          duration: from ? 450 : 600,
          delay: from ? 0 : i * 45,
          easing: "cubic-bezier(.2,.8,.2,1)",
          fill: "backwards",
        }
      );
    });
    places.current = next;
  }, [owners]);

  const toggle = (name: string) => {
    const isOn = active.includes(name);
    if (isOn && active.length === 1) {
      setError("Keep at least one agent on, so the contacts have an owner.");
      return;
    }
    setError("");
    const next = AGENTS.filter((a) => (a === name ? !isOn : active.includes(a)));
    setActive(next);
    setOwners(
      owners
        ? rebalance(owners, next)
        : distribute(
            CONTACTS.map((c) => c.name),
            next
          )
    );
  };

  return (
    <div
      ref={boardRef}
      className="grid rounded-lg border border-line bg-white md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
    >
      {/* Spreadsheet */}
      <div className="border-line max-md:border-b md:border-r">
        <p className="border-b border-line px-4 py-3 font-semibold">
          contacts.xlsx
        </p>
        <table className="w-full table-fixed text-left text-sm">
          <thead className="bg-mist text-muted">
            <tr>
              <th className="px-4 py-1.5 font-semibold">FirstName</th>
              <th className="px-2 py-1.5 font-semibold">Phone</th>
              <th className="px-4 py-1.5 font-semibold">Agent</th>
            </tr>
          </thead>
          <tbody>
            {CONTACTS.map(({ name, phone }) => (
              <tr key={name} className="border-t border-mist">
                <td className="px-4 py-1.5">
                  <span data-row={name}>{name}</span>
                </td>
                <td className="px-2 py-1.5 whitespace-nowrap text-muted tabular-nums">
                  {phone}
                </td>
                <td className="px-4 py-1.5 font-semibold text-petrol">
                  {owners?.[name]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Agents */}
      <div className="flex flex-col">
        <p className="border-b border-line px-4 py-3 font-semibold">
          Switch an agent off and their contacts move to the others
        </p>
        <div className="grid flex-1">
          {AGENTS.map((name) => {
            const on = active.includes(name);
            return (
              <div
                key={name}
                className="flex min-h-19 items-center gap-3 border-b border-mist px-4 py-2"
              >
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  onClick={() => toggle(name)}
                  className="flex min-h-11 w-26 shrink-0 items-center gap-2.5 text-left font-semibold"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors duration-200 ${on ? "bg-petrol" : "bg-[#8ba0a3]"}`}
                  >
                    <span
                      className={`size-4 rounded-full bg-white transition-transform duration-200 ${on ? "translate-x-4" : ""}`}
                    />
                  </span>
                  <span className={on ? "" : "text-muted"}>{name}</span>
                </button>
                <ul className="flex min-w-0 flex-wrap gap-1.5">
                  {CONTACTS.filter((c) => owners?.[c.name] === name).map((contact) => (
                    <li
                      key={contact.name}
                      data-chip={contact.name}
                      className="relative z-10 rounded bg-petrol px-2 py-0.5 text-sm font-medium text-white"
                    >
                      {contact.name}
                    </li>
                  ))}
                  {!on && <li className="text-sm text-muted">Off</li>}
                </ul>
              </div>
            );
          })}
        </div>
        <p
          role="status"
          className={`px-4 py-3 text-sm font-semibold ${error ? "text-danger" : ""}`}
        >
          {error || (owners ? describe(owners, active) : "Sharing the list…")}
        </p>
      </div>
    </div>
  );
}
