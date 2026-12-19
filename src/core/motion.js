const query = matchMedia('(prefers-reduced-motion: reduce)')
/** True when the student's system, or the motion switch of the site, asks for little motion. */
export const calm = () => query.matches || document.documentElement.classList.contains('calm')
