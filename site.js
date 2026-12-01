// Memasang asisten di dalam halaman yang ada. Muat dengan:
//   <script type="module" src="site.js"></script>
// Halaman membutuhkan markup pemasangan dari templates/assistant-section.html.
//
// Halaman ini tidak punya aksi yang mengubah apa pun dan tidak memanggil situs mitra, jadi
// tidak ada dialog aksi sendiri. Kartu izin bawaan runtime tetap dipakai bila runtime
// memintanya.

/**
 * Menjalankan runtime browser di bagian asisten halaman.
 *
 * Runtime diarahkan ke folder ini, jadi manifest, network dan aksi dimuat dari tempat yang
 * sama dengan halaman.
 */
export class AssistantMount {
  /**
   * Pesan chat pertama setelah pengunjung punya kunci: apa yang bisa dilakukan asisten.
   */
  static GREETING = "Halo, saya asisten Antar Desa. Saya bisa sebutkan kota yang dilayani, tarif per kg, estimasi hari, dan menghitung ongkir. Mau tanya apa?";

  /**
   * Kata-kata dialog konfirmasi untuk setiap aksi tak-bisa-dibatalkan. Halaman ini tidak
   * punya satu pun: ia hanya membaca dan menghitung.
   */
  static DIALOGS = {};

  /**
   * Jalankan runtime dan laporkan hasilnya di baris status.
   *
   * :return: Engine runtime, atau null bila boot gagal.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      // Muat runtime di sini, supaya runtime yang hilang atau rusak ikut dilaporkan.
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      // Tanpa kunci, chat belum bisa menjawab. Ini tes yang sama dengan badge "API key"
      // bawaan runtime.
      const needsKey = !booted.engine.mockLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      status.textContent = needsKey
        ? "Asisten butuh kunci penyedia AI milikmu. Masukkan di Pengaturan model AI di bawah."
        : "Asisten tersambung ke halaman ini.";
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      // Halaman harus tetap jalan tanpa asisten.
      status.textContent = "Asisten gagal dimuat. Halaman tetap bisa dipakai langsung.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Ganti pesan chat pertama bawaan runtime dengan GREETING. "Chat baru" menyimpan pesan
   * pertama, jadi sapaan ini bertahan sepanjang kunjungan.
   */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  /**
   * Minta pengunjung mengonfirmasi aksi sebelum berjalan. Halaman ini tidak punya aksi
   * sendiri, jadi semuanya mendapat dialog bawaan runtime.
   *
   * :param items: Aksi yang menunggu konfirmasi.
   * :return: True bila pengunjung mengonfirmasi.
   */
  static async review(items) {
    const confirmed = await AssistantMount.defaultReview(items);
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Tanya pengunjung, dengan kartu izin bawaan runtime, apakah boleh menghubungi situs
   * mitra. Fokuskan kartu selama menunggu, lalu kembalikan fokus ke chat.
   *
   * :param info: Yang ditampilkan kartu, misalnya label mitra dan host serta permintanya.
   * :return: Jawaban kartu, tanpa diubah: "allow", "always" atau "decline".
   */
  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    AssistantMount.keepFocusInChat();
    return decision;
  }

  /**
   * Beri nama kartu izin terbaru sesuai judulnya, untuk pembaca layar. Pindahkan fokus ke
   * judul itu bila fokus ada di chat atau di badan halaman, bukan di formulir halaman.
   */
  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    // Pengunjung mungkin sedang mengetik di formulir halaman. Hanya fokus di chat atau di
    // badan halaman yang dipindah.
    const active = document.activeElement;
    if (active === document.body || active === null || (active.closest && active.closest("#agent-app"))) {
      title.tabIndex = -1;
      title.focus();
    }
  }

  /**
   * Kembalikan fokus ke kolom chat bila dialog atau kartu izin meninggalkannya di badan
   * halaman.
   */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

// Boot hanya di browser. Tes Node mengimpor file ini untuk memeriksa kata-katanya.
if (typeof window !== "undefined") {
  await AssistantMount.start();
}
