// The same table of contents is collapsible above the article on small screens.
const index = document.querySelector('.soda-index');
const narrow = matchMedia('(max-width: 900px)');
function placeIndex() { index.open = !narrow.matches; }
placeIndex();
narrow.addEventListener('change', placeIndex);
