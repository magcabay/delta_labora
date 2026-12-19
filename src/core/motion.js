const query = matchMedia('(prefers-reduced-motion: reduce)')
/** True when the student's system asks for little motion. */
export const calm = () => query.matches
