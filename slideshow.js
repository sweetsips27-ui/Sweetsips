(() => {
  const slides = [
    ['Coffee & Cocoa', 'coffee-cocoa.jpg'],
    ['Lemon & Parsley', 'lemon-parsley.jpg'],
    ['Molasses & Spiced Butter', 'molasses-spiced-butter.jpg'],
    ['Pesto & Walnut', 'pesto-walnut.png'],
    ['Roasted Butter & Molasses', 'roasted-butter-molasses.png'],
    ['Roasted Garlic Butter', 'roasted-garlic-butter.png'],
    ['White Chocolate & Strawberry', 'white-chocolate-strawberry.jpg'],
    ['Apple & Cinnamon', 'apple-cinnamon.jpg'],
    ['Basil & Sun-Dried Tomato', 'basil-sun-dried-tomato.png'],
    ['Caramelized Onion', 'caramelized-onion.jpg'],
    ['Smoked Paprika Butter', 'smoked-paprika-butter.jpg'],
    ['Cream Cheese & Almonds', 'cream-cheese-almonds.jpg'],
    ['Intense Fines Herbes Butter', 'fines-herbes-butter.jpg'],
    ['Dark Chocolate & Sea Salt', 'dark-chocolate-sea-salt.jpg'],
    ['Olive Oil & Rosemary', 'olive-oil-rosemary.jpg'],
    ['Brown Butter, Honey & Vanilla', 'brown-butter-honey-vanilla.jpg'],
    ['Melted Provolone Cheese', 'melted-provolone-cheese.jpg'],
    ['Coconut Curry', 'coconut-curry.png'],
    ['Golden Parmesan Butter', 'golden-parmesan-butter.png'],
    ['Holiday Hot Chocolate', 'holiday-hot-chocolate-fondue.jpg'],
    ['Gingerbread', 'gingerbread-fondue.jpg']
  ];
  const image = document.querySelector('[data-slide-image]');
  const name = document.querySelector('[data-slide-name]');
  const count = document.querySelector('[data-slide-count]');
  const toggle = document.querySelector('[data-slide-toggle]');
  let index = 0;
  let timer = null;
  let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const show = nextIndex => {
    index = (nextIndex + slides.length) % slides.length;
    const [title, src] = slides[index];
    image.src = src;
    image.alt = `${title} Sweet Sips candle in a 12 oz cup`;
    name.textContent = title;
    count.textContent = `${index + 1} / ${slides.length}`;
  };
  const schedule = () => {
    clearInterval(timer);
    timer = playing ? setInterval(() => show(index + 1), 4500) : null;
    toggle.textContent = playing ? 'Pause' : 'Play';
    toggle.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
  };
  document.querySelector('[data-slide-prev]').addEventListener('click', () => { show(index - 1); schedule(); });
  document.querySelector('[data-slide-next]').addEventListener('click', () => { show(index + 1); schedule(); });
  toggle.addEventListener('click', () => { playing = !playing; schedule(); });
  schedule();
})();
