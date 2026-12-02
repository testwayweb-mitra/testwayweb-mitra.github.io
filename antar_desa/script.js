// Halaman Antar Desa: daftar kota yang dilayani, tarif per kg, dan penghitung ongkir.
// Tabel, formulir, serta asisten (site-actions.js dan site.js) memakai data dan metode
// yang sama di App, jadi tidak ada aturan yang disalin dua kali.
//
// Semua angka di sini data contoh untuk demo hackathon, bukan tarif sungguhan.

/**
 * Menjalankan halaman Antar Desa dan menyimpan hasil hitung terakhir di memori halaman.
 *
 * Satu instance, App.page, ada per halaman. Setiap operasi memeriksa seluruh masukannya
 * lebih dulu, menolak dengan {ok: false, reason, field} dan tidak mengubah apa pun.
 */
export class App {
  /**
   * Kota yang dilayani. "days" estimasi hari, "rate" rupiah per kg.
   */
  static CITIES = [
    { id: "jakarta", city: "Jakarta", region: "Jabodetabek", days: 1, rate: 9000 },
    { id: "bekasi", city: "Bekasi", region: "Jabodetabek", days: 1, rate: 8500 },
    { id: "depok", city: "Depok", region: "Jabodetabek", days: 1, rate: 8500 },
    { id: "tangerang", city: "Tangerang", region: "Jabodetabek", days: 1, rate: 8800 },
    { id: "bogor", city: "Bogor", region: "Jabodetabek", days: 1, rate: 8800 },
    { id: "bandung", city: "Bandung", region: "Jawa Barat", days: 2, rate: 11000 },
    { id: "semarang", city: "Semarang", region: "Jawa Tengah", days: 2, rate: 12000 },
    { id: "surabaya", city: "Surabaya", region: "Jawa Timur", days: 3, rate: 14000 },
    { id: "medan", city: "Medan", region: "Sumatera Utara", days: 4, rate: 21000 },
    { id: "makassar", city: "Makassar", region: "Sulawesi Selatan", days: 5, rate: 24000 },
    { id: "jayapura", city: "Jayapura", region: "Papua", days: 6, rate: 32000 },
  ];

  /**
   * Aturan kiriman yang ditampilkan di halaman dan dibaca asisten.
   */
  static RULES = {
    unit: "kg",
    minWeight: 1,
    maxWeight: 25,
    rounding: "Berat dibulatkan ke atas per kilogram.",
    pickupCutOff: "14:00",
    pickupNote: "Kiriman diterima di gudang Cikarang sampai 14.00 untuk berangkat hari itu.",
    items: "Paket 1 sampai 25 kg (di bawah 1 kg dihitung 1 kg): barang kering, tidak mudah pecah, tidak berisi cairan atau baterai.",
    coverage: "Kota di luar daftar belum dilayani. Tidak ada layanan same-day atau antar langsung.",
    payment: "Bayar tunai atau transfer di gudang. Tanpa cod dan tanpa asuransi.",
  };

  /**
   * Alamat, telepon dan jam buka. Ada di sini supaya halaman dan asisten membaca satu
   * sumber, termasuk saat dibaca dari jembatan aksi yang tidak punya elemen halaman.
   */
  static CONTACT = {
    brand: "Antar Desa",
    address: "Jl. Industri Kecil 8, Cikarang Barat, Bekasi",
    phone: "021-5550173",
    hours: "Senin sampai Sabtu, 08.00 sampai 17.00. Minggu tutup.",
    site: "https://testwayweb-mitra.github.io/",
  };

  /**
   * Tautan situs lain yang ditampilkan halaman, supaya asisten bisa mengirim pengunjung
   * ke sana tanpa mengarang alamat.
   */
  static PARTNERS = [
    {
      name: "Sambal Ibu Tini",
      href: "https://testwayweb3.github.io/Hackathon/toko-1/",
      note: "Toko sambal rumahan. Pesanan dan pembayaran diurus toko itu, bukan di sini.",
    },
  ];

  /**
   * Objek halaman yang dipakai halaman, site-actions.js dan site.js.
   */
  static page = null;

  /**
   * Cari kota berdasarkan id.
   *
   * :param id: Id kota.
   * :return: Kota, atau null bila tidak dilayani.
   */
  static findCity(id) {
    for (const city of App.CITIES) {
      if (city.id === id) {
        return city;
      }
    }
    return null;
  }

  /**
   * Format rupiah utuh, misalnya "Rp9.000".
   *
   * :param amount: Jumlah rupiah.
   * :return: Jumlah yang sudah diformat.
   */
  static money(amount) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);
  }

  /**
   * Rapatkan spasi pada teks, seperti yang dibaca pengunjung.
   *
   * :param text: Teksnya.
   * :return: Teks satu baris, sudah dipangkas.
   */
  static plain(text) {
    return String(text).replace(/\s+/g, " ").trim();
  }

  /**
   * Buat penolakan: tidak ada yang berubah, alasannya menjelaskan yang harus diperbaiki.
   *
   * :param reason: Pesan untuk pengunjung.
   * @param field: Masukan yang dimaksud.
   * :return: Penolakan.
   */
  static refusal(reason, field) {
    return { ok: false, reason: reason, field: field };
  }

  /**
   * Buat elemen dengan teks dan kelas opsional. textContent menyimpan masukan sebagai data.
   *
   * :param tag: Nama tag.
   * :param text: Teks, atau undefined bila tidak ada.
   * :param className: Kelas, atau undefined bila tidak ada.
   * :return: Elemen baru.
   */
  static element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) {
      node.textContent = text;
    }
    if (className) {
      node.className = className;
    }
    return node;
  }

  /**
   * Daftar kota dan tarif seperti yang ditampilkan tabel, tanpa objek hidup.
   *
   * :return: Satu entri per kota.
   */
  static cityState() {
    const cities = [];
    for (const city of App.CITIES) {
      cities.push({
        id: city.id,
        city: city.city,
        region: city.region,
        days: city.days,
        rate: App.money(city.rate),
        ratePerKg: city.rate,
      });
    }
    return cities;
  }

  /**
   * Data situs untuk asisten, tanpa hasil hitung. Jembatan aksi memakai ini, karena di
   * sana tidak ada halaman dan tidak ada pengunjung.
   *
   * :return: Kota, aturan dan kontak sebagai JSON biasa.
   */
  static ratesState() {
    return {
      cities: App.cityState(),
      rules: { ...App.RULES },
      contact: { ...App.CONTACT },
      partners: App.PARTNERS.map((partner) => ({ ...partner })),
    };
  }

  /**
   * Cari elemen halaman dan mulai tanpa hasil hitung.
   */
  constructor() {
    this.lastQuote = null;
    this.form = document.querySelector("#quote-form");
    this.cityField = document.querySelector("#quote-city");
    this.weightField = document.querySelector("#quote-weight");
    this.result = document.querySelector("#quote-result");
    this.table = document.querySelector("#city-rows");
  }

  /**
   * Hubungkan formulir dan gambar tabel serta kontak.
   */
  start() {
    this.renderCities();
    this.renderContact();
    this.form.addEventListener("submit", this.onSubmit.bind(this));
  }

  /**
   * Daftar id kota, untuk skema aksi asisten.
   *
   * :return: Id sesuai urutan daftar.
   */
  catalogIds() {
    const ids = [];
    for (const city of App.CITIES) {
      ids.push(city.id);
    }
    return ids;
  }

  /**
   * Data dan hasil hitung terakhir halaman ini, untuk asisten.
   *
   * :return: Data situs ditambah hasil hitung terakhir sebagai salinan.
   */
  getState() {
    return {
      ...App.ratesState(),
      lastQuote: this.lastQuote === null ? null : { ...this.lastQuote },
    };
  }

  /**
   * Hitung ongkir untuk satu kota dan satu berat, tanpa mengubah apa pun.
   *
   * :param cityId: Id kota dari daftar.
   * :param weight: Berat dalam kg, bilangan bulat.
   * :return: {ok: true, quote} atau penolakan.
   */
  quote(cityId, weight) {
    return App.computeQuote(cityId, weight);
  }

  /**
   * Hitung ongkir tanpa objek halaman, supaya jembatan aksi dan tes bisa memakainya di
   * frame tanpa elemen halaman.
   *
   * :param cityId: Id kota dari daftar.
   * :param weight: Berat dalam kg, bilangan bulat.
   * :return: {ok: true, quote} atau penolakan.
   */
  static computeQuote(cityId, weight) {
    const city = App.findCity(cityId);
    if (city === null) {
      return App.refusal(`Kota dengan id "${cityId}" belum dilayani.`, "cityId");
    }
    if (!Number.isInteger(weight) || weight < App.RULES.minWeight) {
      return App.refusal(`Berat minimal ${App.RULES.minWeight} kg, sebagai bilangan bulat.`, "weight");
    }
    if (weight > App.RULES.maxWeight) {
      return App.refusal(`Satu kiriman paling berat ${App.RULES.maxWeight} kg. Pecah jadi beberapa kiriman.`, "weight");
    }
    return {
      ok: true,
      quote: {
        cityId: city.id,
        city: city.city,
        region: city.region,
        weightKg: weight,
        rate: App.money(city.rate),
        total: App.money(city.rate * weight),
        totalRupiah: city.rate * weight,
        days: city.days,
        daysText: `${city.days} hari`,
      },
    };
  }

  /**
   * Tangani formulir: hitung lewat quote() dan tampilkan hasil atau alasan penolakan.
   *
   * :param event: Peristiwa submit.
   */
  onSubmit(event) {
    event.preventDefault();
    const raw = this.weightField.value;
    const weight = Number(raw);
    const result = this.quote(this.cityField.value, raw === "" ? NaN : weight);
    if (!result.ok) {
      this.lastQuote = null;
      this.result.textContent = result.reason;
      this.result.className = "quote-result refusal";
      return;
    }
    this.lastQuote = result.quote;
    this.result.textContent = `${result.quote.weightKg} kg ke ${result.quote.city}: ${result.quote.total}. Estimasi ${result.quote.daysText} setelah berangkat.`;
    this.result.className = "quote-result";
  }

  /**
   * Gambar satu baris tabel per kota.
   */
  renderCities() {
    for (const city of App.CITIES) {
      const row = App.element("tr");
      row.append(
        App.element("th", city.city),
        App.element("td", city.region),
        App.element("td", `± ${city.days} hari`),
        App.element("td", App.money(city.rate)),
      );
      this.table.append(row);
    }
  }

  /**
   * Isi pilihan kota pada formulir.
   */
  fillCityOptions() {
    for (const city of App.CITIES) {
      const option = document.createElement("option");
      option.value = city.id;
      option.textContent = `${city.city} (± ${city.days} hari)`;
      this.cityField.append(option);
    }
  }

  /**
   * Tampilkan alamat, telepon dan jam buka dari CONTACT.
   */
  renderContact() {
    document.querySelector("#contact-address").textContent = App.CONTACT.address;
    document.querySelector("#contact-phone").textContent = App.CONTACT.phone;
    document.querySelector("#contact-hours").textContent = App.CONTACT.hours;
  }
}

// Mulai hanya di halaman situs. Jembatan aksi (bridge/bridge-actions.js) mengimpor file
// ini untuk datanya, di frame yang tidak punya elemen halaman.
if (typeof document !== "undefined" && document.querySelector("#city-rows")) {
  App.page = new App();
  App.page.fillCityOptions();
  App.page.start();
}
