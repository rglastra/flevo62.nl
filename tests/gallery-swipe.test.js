const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

function setup() {
  function element() {
    const listeners = {};
    return {
      addEventListener(type, callback) { (listeners[type] ||= []).push(callback); },
      emit(type, event = {}) { for (const callback of listeners[type] || []) callback(event); }
    };
  }
  const image = element();
  const error = element();
  const caption = element();
  const counter = element();
  const original = element();
  const close = element();
  const prev = element();
  const next = element();
  const viewer = element();
  const parts = {
    '.photo-viewer-image': image, '.photo-error': error, '.photo-caption': caption,
    '.photo-counter': counter, '.photo-original': original, '.photo-close': close,
    '.photo-prev': prev, '.photo-next': next
  };
  viewer.querySelector = selector => parts[selector];
  viewer.showModal = () => {};
  viewer.close = () => viewer.emit('close');
  const links = [0, 1, 2].map(index => Object.assign(element(), {
    href: `photo-${index}.jpg`,
    querySelector: () => ({ alt: `Foto ${index}` }),
    closest: () => null
  }));
  const viewport = { scale: 1 };
  const document = {
    querySelectorAll: () => links,
    querySelector: () => viewer
  };
  runInNewContext(readFileSync('gallery.js', 'utf8'), { document, window: { visualViewport: viewport } });
  links[0].emit('click', { button: 0, preventDefault() {} });
  const stage = { closest: selector => selector === '.photo-stage' ? stage : null };
  const button = { closest: selector => selector === 'button' || selector === '.photo-stage' ? button : null };
  function pointer(type, values = {}) {
    viewer.emit(type, { pointerType: 'touch', isPrimary: true, pointerId: 1, clientX: 200, clientY: 200, target: stage, ...values });
  }
  return { viewer, counter, viewport, pointer, button, next };
}

test('horizontal touch swipes navigate in both directions and wrap', () => {
  const { counter, pointer } = setup();
  pointer('pointerdown');
  pointer('pointerup', { clientX: 110 });
  assert.equal(counter.textContent, '2 / 3');
  pointer('pointerdown');
  pointer('pointerup', { clientX: 290 });
  assert.equal(counter.textContent, '1 / 3');
  pointer('pointerdown');
  pointer('pointerup', { clientX: 290 });
  assert.equal(counter.textContent, '3 / 3');
});

test('taps, vertical gestures, mouse and button interactions do not swipe', () => {
  const { counter, pointer, button, next } = setup();
  pointer('pointerdown'); pointer('pointerup', { clientX: 160 });
  pointer('pointerdown'); pointer('pointerup', { clientX: 140, clientY: 300 });
  pointer('pointerdown', { pointerType: 'mouse' }); pointer('pointerup', { pointerType: 'mouse', clientX: 100 });
  pointer('pointerdown', { target: button }); pointer('pointerup', { target: button, clientX: 100 });
  assert.equal(counter.textContent, '1 / 3');
  next.emit('click');
  assert.equal(counter.textContent, '2 / 3');
});

test('cancelled gestures, multi-touch and zooming do not navigate', () => {
  const { counter, viewport, pointer, viewer } = setup();
  pointer('pointerdown'); pointer('pointercancel'); pointer('pointerup', { clientX: 100 });
  pointer('pointerdown'); pointer('pointerdown', { pointerId: 2, isPrimary: false }); pointer('pointerup', { clientX: 100 });
  pointer('pointerdown'); viewer.emit('close'); pointer('pointerup', { clientX: 100 });
  viewport.scale = 2;
  pointer('pointerdown'); pointer('pointerup', { clientX: 100 });
  assert.equal(counter.textContent, '1 / 3');
});
