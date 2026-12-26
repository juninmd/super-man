import { useEffect, useState } from 'react';

const LINKS = [
  { id: 'tracker', label: 'Habits' },
  { id: 'focus', label: 'Focus' },
  { id: 'journal', label: 'Review' },
  { id: 'memento-mori', label: 'Life' },
  { id: 'guide', label: 'Code' },
  { id: 'vault', label: 'Vault' },
];

/** The page is more than 10,000 px tall and what is used every day sits at the end of it. */
const SectionNav = () => {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    // Only a thin band in the middle of the screen counts, so one section is current at a time.
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        setCurrent((previous) => (isIntersecting ? target.id : previous === target.id ? null : previous));
      }
    }, { rootMargin: '-49% 0px -49% 0px' });
    for (const { id } of LINKS) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <nav aria-label="Sections" className="sticky top-0 z-40 -mx-5 border-b border-white/10 bg-black/85 backdrop-blur-md">
      <ul className="mx-auto flex max-w-4xl justify-between gap-1 px-2 sm:justify-center sm:gap-4">
        {LINKS.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={current === id ? 'location' : undefined}
              className="block border-b-2 border-transparent px-1 min-[360px]:px-2 py-4 text-sm font-bold text-text-secondary transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary aria-[current]:border-primary aria-[current]:text-primary sm:px-4"
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default SectionNav;
