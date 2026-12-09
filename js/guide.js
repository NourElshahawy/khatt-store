// /guide/arabic-fonts: the typed name, live, in each of the four lettering styles
const box = document.getElementById('gname');
if (box) {
  const show = () => {
    const name = box.value.trim() || 'نور';
    document.querySelectorAll('.gp').forEach(el => { el.textContent = name; });
  };
  box.addEventListener('input', show);
  show();
}
