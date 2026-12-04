import TransitionLink from "@/components/TransitionLink";

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="page">
      <p className="mono">404 · The line ends here</p>
      <h1 className="h-page">Lost the thread?</h1>
      <p style={{ marginTop: 30 }}>
        <TransitionLink className="btn-line" href="/">
          Back to the start
        </TransitionLink>
      </p>
    </main>
  );
}
