// Aksi yang dibagikan situs ini ke situs agen lain, lewat jembatan aksinya.
// Build menamai file ini di bridge/agent-manifest.json. Saat asisten situs lain memanggil
// situs ini, jembatan memuatnya di frame tersembunyi pada origin situs ini, yang tidak
// punya halaman. Hanya nama di "actions.agentTools" manifest yang sampai ke agen mitra.
import { App } from "../script.js";

/**
 * Membagikan bacaan situs ini ke situs mitra yang memanggil jaringannya.
 *
 * Kedua bacaan berjalan di sini, di frame tersembunyi pada origin situs ini, dengan kode
 * situs ini. Tidak ada yang mengubah apa pun, dan tidak ada di sini yang bisa melihat
 * halaman atau apa yang dilakukan satu pengunjung di halamannya.
 */
class BridgeActions {
  /**
   * Situs yang boleh memanggil bacaan ini, sebagai origin persis dengan portnya.
   */
  static CALLERS = [
    "https://testwayweb3.github.io",
  ];

  /**
   * Daftarkan bacaan bersama.
   *
   * :param actions: Fasad registry runtime dengan metode register(definition).
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.quoteAction());
  }

  /**
   * Jelaskan bacaan atas daftar kota, tarif dan aturan situs ini.
   *
   * :return: Definisi aksi.
   */
  static readStateAction() {
    return {
      // Aksi halaman punya nama dan masukan sama, jadi instruksi jaringan cocok untuk
      // keduanya.
      name: "get_site_state",
      description: "Baca kota yang dilayani Antar Desa dengan tarif per kg, wilayah dan estimasi hari, aturan kiriman (berat, cut-off, barang, pembayaran, jangkauan), alamat gudang, telepon, jam buka dan tautan toko mitra. Tidak mengubah apa pun. Panggil sebelum menjawab soal kota, tarif, jadwal atau aturan.",
      effect: "read",
      availability: "bridge",
      // Kota, tarif dan aturan sudah tampil di halaman publik situs ini.
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  /**
   * Jelaskan bacaan yang menghitung ongkir untuk satu kota dan satu berat.
   *
   * :return: Definisi aksi.
   */
  static quoteAction() {
    return {
      name: "quote_shipping",
      description: "Hitung ongkir ke satu kota untuk satu berat bulat dalam kg, memakai tarif per kg situs ini. Memberi tarif, total rupiah dan estimasi hari, atau alasan penolakan bila kota atau berat di luar aturan. Tidak memesan dan tidak mengubah apa pun.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["cityId", "weight"],
        properties: {
          cityId: {
            type: "string",
            enum: App.CITIES.map((city) => city.id),
            description: "Id kota dari website_get_site_state.",
          },
          weight: {
            type: "integer",
            minimum: 1,
            maximum: 25,
            description: "Berat dalam kilogram bulat.",
          },
        },
      },
      execute: BridgeActions.quote,
    };
  }

  /**
   * Baca data situs ini.
   *
   * :return: Kota, aturan, kontak dan mitra.
   */
  static readState() {
    return App.ratesState();
  }

  /**
   * Hitung ongkir dengan operasi milik halaman, yang tidak menyentuh elemen halaman.
   *
   * :param args: Argumen yang sudah diperiksa terhadap inputSchema.
   * :return: Kutipan ongkir, atau penolakan.
   */
  static quote(args) {
    return App.computeQuote(args.cityId, args.weight);
  }
}

// Jembatan memanggil ekspor registerActions milik modul.
export const registerActions = BridgeActions.registerActions;
