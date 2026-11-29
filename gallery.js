const galleryLinks = [...document.querySelectorAll('.gallery-grid a')];
const viewer = document.querySelector('.photo-viewer');
const viewerImage = viewer.querySelector('.photo-viewer-image');
const caption = viewer.querySelector('.photo-caption');
const counter = viewer.querySelector('.photo-counter');
let currentPhoto = 0;

function showPhoto(index) {
  currentPhoto = (index + galleryLinks.length) % galleryLinks.length;
  const link = galleryLinks[currentPhoto];
  const image = link.querySelector('img');
  viewerImage.src = link.href;
  viewerImage.alt = image.alt;
  caption.textContent = image.alt;
  counter.textContent = `${currentPhoto + 1} / ${galleryLinks.length}`;
}

if (typeof viewer.showModal === 'function') {
  galleryLinks.forEach((link, index) => {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showPhoto(index);
      viewer.showModal();
    });
  });

  viewer.querySelector('.photo-close').addEventListener('click', () => viewer.close());
  viewer.querySelector('.photo-prev').addEventListener('click', () => showPhoto(currentPhoto - 1));
  viewer.querySelector('.photo-next').addEventListener('click', () => showPhoto(currentPhoto + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showPhoto(currentPhoto - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(currentPhoto + 1);
    }
  });
}
