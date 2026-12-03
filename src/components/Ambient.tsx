/**
 * Fundo fixo e estático: textura de grão sobre ferro. Sem animação contínua —
 * o movimento da página fica concentrado no hero 3D.
 */
export function Ambient() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 bg-brasa-950" />
      <div className="grain absolute inset-0 mix-blend-overlay" />
    </div>
  );
}
