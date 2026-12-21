import './style.css';
import { supabase, configured } from './supabase.js';
import { h } from './dom.js';

const app = document.getElementById('app');
const JENIS = { obat: 'Obat', alat: 'Alat' };
const state = {
  session: null,
  items: [],
  loading: true,
  error: '',
  filter: 'semua',
  q: '',
  view: 'list',
  current: null,
};

const badge = (jenis) => h('span', { class: 'badge ' + jenis }, JENIS[jenis] || jenis);

function header() {
  return h(
    'header',
    { class: 'top' },
    h('a', { href: '#/', class: 'brand' }, 'Pustaka Praktik'),
    state.session
      ? h('button', { class: 'btn ghost small', type: 'button', onclick: logout }, 'Keluar')
      : h('a', { class: 'btn ghost small', href: '#/masuk' }, 'Masuk')
  );
}

function footer() {
  return h(
    'p',
    { class: 'foot' },
    'Catatan pribadi untuk belajar. Cek ulang ke SOP rumah sakit atau sumber obat resmi. Jangan tulis data pasien.'
  );
}

function rows() {
  if (state.loading) return [h('p', { class: 'muted' }, 'Memuat catatan…')];
  if (state.error) return [h('p', { class: 'error', role: 'alert' }, state.error)];
  const q = state.q.trim().toLowerCase();
  const list = state.items.filter(
    (i) =>
      (state.filter === 'semua' || i.jenis === state.filter) &&
      (!q || (i.nama + ' ' + i.fungsi).toLowerCase().includes(q))
  );
  if (!list.length) {
    const text = state.items.length
      ? 'Tidak ada yang cocok. Coba kata kunci lain.'
      : 'Belum ada catatan.' + (state.session ? ' Tekan Tambah catatan untuk mulai.' : '');
    return [h('p', { class: 'muted' }, text)];
  }
  return list.map((i) =>
    h(
      'a',
      { class: 'row', href: '#/catatan/' + i.id },
      h('span', { class: 'row-text' }, h('span', { class: 'row-title' }, i.nama), h('span', { class: 'row-sub' }, i.fungsi)),
      badge(i.jenis)
    )
  );
}

function listView() {
  const search = h('input', {
    type: 'search',
    class: 'field',
    placeholder: 'Cari obat atau alat',
    'aria-label': 'Cari obat atau alat',
    value: state.q,
  });
  const hasil = h('div', { class: 'list' });
  const fill = () => hasil.replaceChildren(...rows());
  search.addEventListener('input', () => {
    state.q = search.value;
    fill();
  });
  fill();
  const chips = ['semua', 'obat', 'alat'].map((f) =>
    h(
      'button',
      {
        type: 'button',
        class: 'chip' + (state.filter === f ? ' on' : ''),
        'aria-pressed': state.filter === f ? 'true' : 'false',
        onclick: () => {
          state.filter = f;
          render();
        },
      },
      f === 'semua' ? 'Semua' : JENIS[f]
    )
  );
  return h(
    'main',
    {},
    h('h1', {}, 'Catatan dari lapangan'),
    h('p', { class: 'lead' }, 'Nama obat dan alat beserta fungsinya, dicatat langsung saat praktik.'),
    search,
    h('div', { class: 'chips' }, chips),
    hasil,
    state.session ? h('a', { class: 'btn primary block', href: '#/tambah' }, 'Tambah catatan') : null,
    footer()
  );
}

function section(title, text) {
  return text ? h('section', { class: 'card' }, h('h2', {}, title), h('p', { class: 'body' }, text)) : null;
}

async function hapus(item) {
  if (!confirm('Hapus catatan "' + item.nama + '"?')) return;
  const { error } = await supabase.from('catatan').delete().eq('id', item.id);
  if (error) {
    alert('Gagal menghapus. Pastikan kamu sudah masuk, lalu coba lagi.');
    return;
  }
  state.items = state.items.filter((i) => i.id !== item.id);
  location.hash = '#/';
}

function detailView(item) {
  return h(
    'main',
    {},
    h('a', { class: 'back', href: '#/' }, '‹ Kembali'),
    h('div', { class: 'title-row' }, badge(item.jenis)),
    h('h1', {}, item.nama),
    section('Fungsi', item.fungsi),
    section('Perhatian', item.perhatian),
    section('Catatan saya', item.catatan_saya),
    state.session
      ? h(
          'div',
          { class: 'actions' },
          h('a', { class: 'btn primary', href: '#/ubah/' + item.id }, 'Ubah'),
          h('button', { class: 'btn danger', type: 'button', onclick: () => hapus(item) }, 'Hapus')
        )
      : null,
    footer()
  );
}

function group(label, id, control, hint) {
  return h('div', { class: 'group' }, h('label', { for: id }, label), control, hint ? h('p', { class: 'hint' }, hint) : null);
}

function formView(item) {
  const edit = Boolean(item);
  const err = h('p', { class: 'error', role: 'alert' });
  const jenis = h(
    'select',
    { class: 'field', id: 'f-jenis' },
    h('option', { value: 'obat' }, 'Obat'),
    h('option', { value: 'alat' }, 'Alat')
  );
  jenis.value = item ? item.jenis : state.filter === 'alat' ? 'alat' : 'obat';
  const nama = h('input', { class: 'field', id: 'f-nama', maxlength: '120', autocomplete: 'off', value: item ? item.nama : '' });
  const fungsi = h('textarea', { class: 'field', id: 'f-fungsi', rows: '3', maxlength: '1000', value: item ? item.fungsi : '' });
  const perhatian = h('textarea', { class: 'field', id: 'f-perhatian', rows: '3', maxlength: '1000', value: item && item.perhatian ? item.perhatian : '' });
  const saya = h('textarea', { class: 'field', id: 'f-saya', rows: '3', maxlength: '1000', value: item && item.catatan_saya ? item.catatan_saya : '' });
  const submit = h('button', { class: 'btn primary block', type: 'submit' }, 'Simpan catatan');

  const form = h(
    'form',
    {
      class: 'stack',
      novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        const payload = {
          jenis: jenis.value,
          nama: nama.value.trim(),
          fungsi: fungsi.value.trim(),
          perhatian: perhatian.value.trim() || null,
          catatan_saya: saya.value.trim() || null,
        };
        if (!payload.nama || !payload.fungsi) {
          err.textContent = 'Isi nama dan fungsi dulu.';
          return;
        }
        err.textContent = '';
        submit.disabled = true;
        submit.textContent = 'Menyimpan…';
        const req = edit
          ? supabase.from('catatan').update(payload).eq('id', item.id)
          : supabase.from('catatan').insert(payload);
        const { data, error } = await req.select().single();
        if (error) {
          err.textContent = 'Gagal menyimpan. Pastikan kamu sudah masuk, lalu coba lagi.';
          submit.disabled = false;
          submit.textContent = 'Simpan catatan';
          return;
        }
        state.items = edit ? state.items.map((i) => (i.id === data.id ? data : i)) : [data, ...state.items];
        location.hash = '#/catatan/' + data.id;
      },
    },
    group('Jenis', 'f-jenis', jenis),
    group('Nama', 'f-nama', nama),
    group('Fungsi', 'f-fungsi', fungsi),
    group('Perhatian', 'f-perhatian', perhatian, 'Opsional. Hal yang perlu dicek atau diwaspadai.'),
    group('Catatan saya', 'f-saya', saya, 'Opsional. Di mana kamu menemukannya.'),
    err,
    submit
  );
  return h(
    'main',
    {},
    h('a', { class: 'back', href: edit ? '#/catatan/' + item.id : '#/' }, '‹ Batal'),
    h('h1', {}, edit ? 'Ubah catatan' : 'Tambah catatan'),
    form
  );
}

function loginView() {
  const err = h('p', { class: 'error', role: 'alert' });
  const email = h('input', { class: 'field', id: 'l-email', type: 'email', autocomplete: 'username' });
  const pass = h('input', { class: 'field', id: 'l-pass', type: 'password', autocomplete: 'current-password' });
  const submit = h('button', { class: 'btn primary block', type: 'submit' }, 'Masuk');
  const form = h(
    'form',
    {
      class: 'stack',
      novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        if (!email.value.trim() || !pass.value) {
          err.textContent = 'Isi email dan kata sandi dulu.';
          return;
        }
        err.textContent = '';
        submit.disabled = true;
        submit.textContent = 'Masuk…';
        const { error } = await supabase.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
        if (error) {
          err.textContent = 'Email atau kata sandi salah.';
          submit.disabled = false;
          submit.textContent = 'Masuk';
          return;
        }
        location.hash = '#/';
      },
    },
    group('Email', 'l-email', email),
    group('Kata sandi', 'l-pass', pass),
    err,
    submit
  );
  return h(
    'main',
    {},
    h('a', { class: 'back', href: '#/' }, '‹ Kembali'),
    h('h1', {}, 'Masuk'),
    h('p', { class: 'lead' }, 'Hanya pemilik catatan yang perlu masuk. Pengunjung lain bisa membaca tanpa akun.'),
    form
  );
}

function setupView() {
  return h(
    'main',
    {},
    h('h1', {}, 'Belum tersambung ke Supabase'),
    h('p', { class: 'lead' }, 'Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di file .env, lalu jalankan ulang. Langkah lengkapnya ada di README.')
  );
}

function notFound() {
  return h('main', {}, h('a', { class: 'back', href: '#/' }, '‹ Kembali'), h('h1', {}, 'Catatan tidak ditemukan'), h('p', { class: 'lead' }, 'Mungkin sudah dihapus.'));
}

function render() {
  if (!configured) {
    app.replaceChildren(header(), setupView());
    return;
  }
  let body;
  if (state.view === 'login') body = loginView();
  else if (state.view === 'form') body = formView(state.current);
  else if (state.view === 'detail') body = detailView(state.current);
  else if (state.view === 'missing') body = notFound();
  else body = listView();
  app.replaceChildren(header(), body);
  window.scrollTo(0, 0);
}

function route() {
  const [page, id] = location.hash.replace(/^#\/?/, '').split('/');
  state.current = null;
  state.view = 'list';
  if (page === 'masuk') state.view = 'login';
  else if (page === 'tambah') state.view = state.session ? 'form' : 'login';
  else if (page === 'catatan' || page === 'ubah') {
    const item = state.items.find((i) => i.id === id);
    if (!item) state.view = state.loading ? 'list' : 'missing';
    else {
      state.current = item;
      state.view = page === 'ubah' && state.session ? 'form' : 'detail';
    }
  }
  render();
}

async function load() {
  state.loading = true;
  state.error = '';
  render();
  const { data, error } = await supabase.from('catatan').select('*').order('created_at', { ascending: false });
  state.loading = false;
  if (error) state.error = 'Gagal memuat catatan. Cek koneksi lalu coba lagi.';
  else state.items = data;
  route();
}

async function logout() {
  await supabase.auth.signOut();
  location.hash = '#/';
  route();
}

async function init() {
  if (!configured) {
    render();
    return;
  }
  const { data } = await supabase.auth.getSession();
  state.session = data.session;
  supabase.auth.onAuthStateChange((_event, session) => {
    const changed = (session ? session.user.id : null) !== (state.session ? state.session.user.id : null);
    state.session = session;
    if (changed) route();
  });
  window.addEventListener('hashchange', route);
  await load();
}

init();
