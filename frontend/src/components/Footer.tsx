const links = [
  ["GitHub", "https://github.com/Vivek-DK"],
  ["LinkedIn", "https://linkedin.com/in/vivekdk1310"],
  ["Email", "mailto:vivek.dkrishnamurthy@gmail.com"],
];

export default function Footer() {
  return (
    <footer className="on-dark bg-petrol text-on-petrol">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-4 py-8">
        <p>
          Built by Vivek D K with React, TypeScript, Node.js, Express and
          MongoDB.
        </p>
        <ul className="flex gap-6">
          {links.map(([label, href]) => (
            <li key={label}>
              <a
                href={href}
                {...(href.startsWith("http") && {
                  target: "_blank",
                  rel: "noopener noreferrer",
                })}
                className="inline-block py-2 font-semibold text-white underline decoration-on-petrol/50 underline-offset-4 hover:decoration-white"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
