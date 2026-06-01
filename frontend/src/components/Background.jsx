// Decorative animated aurora — slow floating blurred gradient blobs.
// Purely visual, pointer-events disabled, sits behind all content.
export default function Background() {
  return (
    <div className="aurora" aria-hidden="true">
      <span className="b1" />
      <span className="b2" />
      <span className="b3" />
    </div>
  );
}
