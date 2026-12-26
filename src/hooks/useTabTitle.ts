import { useEffect } from 'react';

/** Shows `title` in the browser tab while it is set, and puts the page's own title back afterwards. */
export const useTabTitle = (title: string | null) => {
  useEffect(() => {
    if (title === null) return;
    const pageTitle = document.title;
    document.title = title;
    return () => { document.title = pageTitle; };
  }, [title]);
};
