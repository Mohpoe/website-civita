-- =============================================================================
-- CIVITA - Migrasi 007: pembersihan copywriting katalog dan pengaturan situs
--
-- Menulis ulang judul, deskripsi, daftar isi, format, dan ukuran berkas produk
-- aktif agar ringkas, konsisten memakai "kamu", dan sesuai dengan berkas nyata.
-- Juga merapikan nama serta deskripsi kategori, memisahkan label kategori
-- worksheet menjadi "Worksheet Anak", dan menyelaraskan deskripsi situs.
--
-- Harga, slug, status aktif, gambar, URL berkas, pesanan, dan testimoni tidak
-- disentuh. Aman dijalankan berulang dan menghasilkan isi yang sama. Jalankan
-- sekali sebelum melakukan perubahan manual pada produk yang sama.
-- =============================================================================

BEGIN;

UPDATE categories
SET name = 'Cover Letter', description = 'Contoh cover letter bahasa Inggris untuk melamar kerja di perusahaan lokal maupun internasional.'
WHERE slug = 'cover-letter' AND name = 'Cover Letter';

UPDATE categories
SET name = 'Resume ATS Friendly', description = 'Resume satu halaman tanpa foto yang rapi dan mudah dibaca sistem ATS.'
WHERE slug = 'resume-ats-friendly' AND name = 'Resume ATS Friendly ';

UPDATE categories
SET name = 'Surat Lamaran', description = 'Template surat lamaran formal sesuai posisi dan perusahaan yang dilamar.'
WHERE slug = 'surat-lamaran' AND name = 'Surat Lamaran';

UPDATE categories
SET name = 'Surat Resign', description = 'Surat pengunduran diri yang sopan dan profesional.'
WHERE slug = 'surat-resign' AND name = 'Surat Resign';

UPDATE categories
SET name = 'Template CV ATS Friendly', description = 'Template CV ATS-friendly yang bisa diedit untuk berbagai posisi.'
WHERE slug = 'template-cv-ats-friendly' AND name = 'Template CV ATS Friendly ';

UPDATE categories
SET name = 'Template CV Basic', description = 'Template CV PowerPoint sederhana untuk melamar cepat di berbagai bidang.'
WHERE slug = 'template-cv-basic' AND name = 'Template CV Basic';

UPDATE categories
SET name = 'Template CV Kreatif', description = 'Template CV visual berbasis PowerPoint untuk posisi kreatif dan manajerial.'
WHERE slug = 'template-cv-kreatif' AND name = 'Template CV Kreatif  ';

UPDATE categories
SET name = 'Worksheet Anak', description = 'Lembar kerja anak siap cetak untuk latihan motorik, berhitung, dan sains dasar.'
WHERE slug = 'worksheet' AND name = 'Worksheet ';

UPDATE site_settings
SET description = 'Jasa pembuatan CV ATS-friendly, resume, surat lamaran, dan cover letter. Template CV siap edit untuk berbagai profesi. Bahasa Indonesia & Inggris.'
WHERE id = 'default'
  AND description = 'Jasa pembuatan CV ATS-friendly, CV kreatif, surat lamaran, dan portfolio profesional. Desain rapi, siap kerja!';

UPDATE products
SET title = 'Template Cover Letter Bahasa Inggris – HSE Supervisor & HSE Inspector',
    short_desc = 'Template cover letter bahasa Inggris untuk posisi HSE Supervisor dan HSE Inspector di sektor migas, konstruksi, dan EPC.',
    long_desc = 'Cocok untuk kamu yang melamar posisi HSE di perusahaan multinasional, proyek EPC, atau industri migas dan konstruksi. Template ini memakai bahasa Inggris profesional dengan istilah K3 yang relevan, mulai dari risk assessment hingga permit to work.

Isi sudah berupa draf realistis yang bisa kamu sesuaikan dengan pengalaman, sertifikasi, dan perusahaan tujuan. Simpan sebagai PDF setelah diedit, lalu siap dikirim lewat email atau LinkedIn.',
    features = '["File DOCX siap edit di Microsoft Word","Format surat resmi bahasa Inggris","Bagian pengalaman K3, risk assessment, dan permit to work","Draf teks realistis untuk disesuaikan","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'DOCX',
    file_size = '15 KB'
WHERE id = 'prod_e422f656'
  AND slug = 'template-cover-letter-surat-lamaran-kerja-bahasa-inggris-hse-supervisor-hse-inspector-format-word-docx';

UPDATE products
SET title = 'Template Resume ATS Friendly – Mekanik',
    short_desc = 'Template resume ATS-friendly untuk posisi Mekanik di pertambangan, konstruksi, dan industri. Rapi, mudah diedit, dan siap dikirim.',
    long_desc = 'Dibuat untuk kamu yang melamar posisi Mekanik, baik pemula maupun berpengalaman. Susunannya satu kolom, tanpa grafik rumit, dan mudah dibaca sistem ATS maupun HRD.

Bagian pengalaman, keahlian teknis, pendidikan, dan sertifikasi sudah disiapkan sebagai kerangka. Ganti isinya dengan data dan pengalamanmu, lalu ekspor ke PDF sebelum mengirim lamaran.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip ZIP","Format ATS-friendly satu kolom","Bagian profil, pengalaman kerja, pendidikan, dan keahlian","Ruang untuk sertifikasi dan pelatihan","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (DOCX + PDF)',
    file_size = '156 KB'
WHERE id = 'prod_b73b9813'
  AND slug = 'template-resume-ats-friendly-mekanik';

UPDATE products
SET title = 'Template Resume ATS Friendly – Operator Wheel Loader',
    short_desc = 'Template resume ATS-friendly untuk posisi Operator Wheel Loader di pertambangan, konstruksi, dan perkebunan.',
    long_desc = 'Dibuat untuk kamu yang melamar posisi Operator Wheel Loader, baik pemula maupun berpengalaman. Format satu kolom tanpa grafik rumit agar mudah dibaca ATS dan HRD.

Bagian profil, pengalaman kerja, keahlian teknis, pendidikan, serta sertifikasi dan lisensi sudah disiapkan sebagai kerangka. Sesuaikan dengan pengalamanmu, lalu ekspor ke PDF.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip ZIP","Format ATS-friendly satu kolom","Bagian profil, pengalaman kerja, pendidikan, dan keahlian","Ruang untuk sertifikasi dan lisensi","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (DOCX + PDF)',
    file_size = '209 KB'
WHERE id = 'prod_21bcfc9f'
  AND slug = 'template-resume-ats-friendly-operator-wheel-loader';

UPDATE products
SET title = 'Template CV ATS Friendly Bahasa Inggris – Logistics, Warehouse & Supply Chain',
    short_desc = 'Template CV bahasa Inggris format DOCX untuk posisi logistik, warehouse, dan supply chain. Layout ATS-friendly dan siap diedit.',
    long_desc = 'Pas untuk melamar ke perusahaan multinasional, ekspedisi, atau bidang pergudangan yang meminta CV bahasa Inggris. Layout satu kolom dan bersih agar mudah dibaca ATS.

Di dalamnya ada contoh ringkasan profil, pengalaman kerja, keahlian teknis seperti ERP/WMS, pendidikan, dan sertifikasi. Sesuaikan dengan riwayatmu, lalu simpan sebagai PDF.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip RAR","Layout ATS-friendly satu kolom","Contoh professional summary dan pengalaman logistik","Bagian education, certifications, hard skills, dan soft skills","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'RAR (DOCX + PDF)',
    file_size = '160 KB'
WHERE id = 'prod_02e9cd9d'
  AND slug = 'template-cv-ats-friendly-english-logistics-warehouse-supply-chain-format-word-docx';

UPDATE products
SET title = 'Template CV ATS Friendly Bahasa Inggris – Public Relations, Communication & Government Affairs',
    short_desc = 'Template CV bahasa Inggris tanpa foto untuk bidang Public Relations, komunikasi, dan government affairs. Format ATS-friendly dan mudah diedit.',
    long_desc = 'Cocok untuk lamaran ke perusahaan multinasional, instansi, atau organisasi global yang meminta CV bahasa Inggris tanpa foto. Layout satu kolom bersih dengan penekanan pada pengalaman komunikasi strategis dan government relations.

Tersedia contoh ringkasan profil, riwayat kerja, pendidikan, sertifikasi, hingga bagian publikasi buku atau jurnal. Edit sesuai pengalamanmu, lalu ekspor ke PDF.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip ZIP","Format ATS-friendly tanpa foto","Contoh professional summary dan pengalaman PR","Bagian education, certifications, publikasi, dan keahlian","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (DOCX + PDF)',
    file_size = '156 KB'
WHERE id = 'prod_fecc7756'
  AND slug = 'template-cv-ats-friendly-english-public-relations-communication-government-affairs-format-word-docx-tanpa-foto';

UPDATE products
SET title = 'Template Resume Bahasa Inggris – Policy Owner Services (Finance)',
    short_desc = 'Template resume ATS-friendly bahasa Inggris untuk posisi Policy Owner Services di industri keuangan dan asuransi.',
    long_desc = 'Dirancang untuk melamar posisi administrasi polis, layanan nasabah, atau operasional keuangan di perusahaan asuransi dan lembaga keuangan. Formatnya ringkas dan ramah ATS.

Template mencakup bagian profil, pengalaman kerja, pendidikan, dan keahlian yang relevan dengan industri keuangan. Edit dengan data dan pengalamanmu, lalu kirim dalam format PDF.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip ZIP","Format resume ATS-friendly","Bagian profil, pengalaman kerja, pendidikan, dan keahlian","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (DOCX + PDF)',
    file_size = '157 KB'
WHERE id = 'prod_b537f9b6'
  AND slug = 'template-resume-english-policy-owner-services-finance';

UPDATE products
SET title = 'Template Resume Bahasa Indonesia – Manager Social Community',
    short_desc = 'Template resume ATS-friendly untuk posisi Manager Social Community atau pengelola program sosial.',
    long_desc = 'Untuk kamu yang melamar posisi manajerial di yayasan, organisasi sosial, atau perusahaan yang bergerak di bidang komunitas. Resume disusun rapi dengan penekanan pada kepemimpinan, strategi program, dan kemitraan.

Isi template bisa langsung diedit sesuai riwayat kerja dan pencapaianmu. Ekspor ke PDF setelah selesai.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip ZIP","Format resume ATS-friendly","Bagian profil, pengalaman kerja, pendidikan, dan keahlian","Ruang untuk pencapaian manajerial dan kemitraan","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (DOCX + PDF)',
    file_size = '168 KB'
WHERE id = 'prod_fe741fd0'
  AND slug = 'template-resume-manager-social-community-bahasa-indonesia';

UPDATE products
SET title = 'Template Resume ATS Friendly Bahasa Inggris – Senior Piping / Pipeline Engineer',
    short_desc = 'Template resume bahasa Inggris tanpa foto untuk Senior Piping / Pipeline Engineer di sektor migas, EPC, dan energi.',
    long_desc = 'Pas untuk melamar posisi senior di perusahaan migas, petrokimia, pembangkit listrik, atau proyek EPC multinasional. Layout bersih tanpa foto dengan penekanan pada proyek onshore/offshore, software teknik, dan pengalaman PMC/EPC.

Di dalamnya tersedia contoh ringkasan profil, pengalaman kerja, sertifikasi, dan keahlian teknis seperti piping stress analysis dan 3D modeling. Sesuaikan dengan pengalamanmu, lalu simpan sebagai PDF.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip RAR","Format ATS-friendly tanpa foto","Contoh summary dan pengalaman senior engineer","Bagian sertifikasi, pendidikan, dan hard skills","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'RAR (DOCX + PDF)',
    file_size = '169 KB'
WHERE id = 'prod_1aac4c1b'
  AND slug = 'template-resume-ats-friendly-english-senior-piping-pipeline-engineer-tanpa-foto';

UPDATE products
SET title = 'Template Resume ATS Friendly – Warehouse (Bahasa Indonesia)',
    short_desc = 'Template resume ATS-friendly bahasa Indonesia untuk melamar posisi warehouse dan pergudangan.',
    long_desc = 'Template siap pakai untuk melamar kerja di gudang, distribusi, atau operasional warehouse. Formatnya sederhana dan ramah ATS, dengan bagian pengalaman kerja, pendidikan, dan keahlian yang mudah disesuaikan.

Edit langsung di Microsoft Word dengan data dan pengalamanmu, lalu ekspor ke PDF.',
    features = '["File DOCX siap edit di Microsoft Word","Format ATS-friendly satu kolom","Bagian pengalaman kerja, pendidikan, dan keahlian","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (DOCX)',
    file_size = '20 KB'
WHERE id = 'prod_22e061ee'
  AND slug = 'template-resume-untuk-warehouse-bahasa-indonesia';

UPDATE products
SET title = 'Template Surat Lamaran Kerja – Foreman Tyre',
    short_desc = 'Template surat lamaran bahasa Indonesia untuk posisi Foreman Tyre. Formal, rapi, dan tinggal diedit sebelum dikirim.',
    long_desc = 'Template surat lamaran untuk posisi Foreman Tyre di industri pertambangan, konstruksi, atau manufaktur. Struktur bahasanya formal dan langsung menyoroti pengalaman pengawasan serta keselamatan kerja.

Ganti data diri, perusahaan tujuan, dan pengalamanmu, lalu simpan sebagai PDF atau cetak.',
    features = '["File DOCX siap edit di Microsoft Word","Struktur surat lamaran formal","Bagian pengalaman kerja dan kesiapan ditempatkan","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'DOCX',
    file_size = '16 KB'
WHERE id = 'prod_5932f625'
  AND slug = 'surat-lamaran-kerja-foreman-tyre';

UPDATE products
SET title = 'Template Surat Lamaran Kerja – Mandor Operasional & Personal Afdeling',
    short_desc = 'Template surat lamaran bahasa Indonesia untuk posisi Mandor Operasional dan Personal Afdeling di industri perkebunan.',
    long_desc = 'Dibuat untuk melamar posisi mandor di perusahaan perkebunan. Surat disusun formal dengan penekanan pada pengalaman pengawasan lapangan, manajemen tenaga kerja, dan pencapaian target harian.

File dapat diedit di Microsoft Word. Lengkapi data diri dan pengalamanmu, lalu kirim sebagai PDF atau cetak.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip ZIP","Struktur surat lamaran formal","Bagian pengalaman pengawasan dan operasional lapangan","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (DOCX + PDF)',
    file_size = '149 KB'
WHERE id = 'prod_879f0fd6'
  AND slug = 'surat-lamaran-kerja-mandor-operasional-dan-personal-afdeling';

UPDATE products
SET title = 'Template Surat Lamaran Kerja – Admin Sekolah & Pendidikan',
    short_desc = 'Template surat lamaran untuk posisi admin sekolah dan lembaga pendidikan. Formal, rapi, dan siap diedit.',
    long_desc = 'Cocok untuk melamar posisi staf administrasi di sekolah, madrasah, atau lembaga pendidikan. Surat ditulis formal dengan penekanan pada pengalaman administrasi akademik, koordinasi kegiatan, dan komitmen kerja.

Sesuaikan isi dengan pengalamanmu, lalu simpan sebagai PDF atau cetak untuk melamar online maupun offline.',
    features = '["File DOCX siap edit di Microsoft Word","Struktur surat lamaran formal","Bagian pengalaman administrasi dan lampiran berkas","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'DOCX',
    file_size = '16 KB'
WHERE id = 'prod_eb4ae249'
  AND slug = 'template-surat-lamaran-kerja-admin-sekolah-pendidikan-format-word-docx';

UPDATE products
SET title = 'Template Surat Lamaran Kerja – Admin Staff',
    short_desc = 'Template surat lamaran untuk posisi Admin Staff format RTF. Formal, ringkas, dan mudah diedit.',
    long_desc = 'Untuk lamaran posisi staf administrasi di perusahaan maupun instansi. Surat disusun formal dan ringkas dengan bagian pengalaman kerja, kompetensi dasar, dan daftar lampiran.

Format RTF bisa dibuka di Microsoft Word atau pengolah kata lain. Edit sesuai data diri dan pengalamanmu, lalu kirim sebagai PDF.',
    features = '["File RTF siap edit","Struktur surat lamaran formal","Bagian pengalaman kerja dan kompetensi","Daftar lampiran berkas pendukung","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'RTF',
    file_size = '61 KB'
WHERE id = 'prod_cf43d295'
  AND slug = 'template-surat-lamaran-kerja-admin-staff-format-word-rtf-siap-pakai';

UPDATE products
SET title = 'Template Surat Lamaran Kerja – Finance & Accounting',
    short_desc = 'Template surat lamaran untuk posisi Finance & Accounting. Formal, rapi, dan mudah disesuaikan.',
    long_desc = 'Untuk melamar posisi staf finance, accounting, atau administrasi keuangan. Surat menyoroti pengalaman pencatatan keuangan, laporan, dan penguasaan Excel atau Google Sheets.

Edit data diri dan pengalamanmu di Microsoft Word, lalu kirim dalam format PDF atau versi cetak.',
    features = '["File DOCX siap edit di Microsoft Word","Struktur surat lamaran formal","Bagian pengalaman keuangan dan kompetensi teknis","Daftar lampiran berkas pendukung","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'DOCX',
    file_size = '17 KB'
WHERE id = 'prod_2b8a8f1d'
  AND slug = 'template-surat-lamaran-kerja-finance-accounting-format-word-docx';

UPDATE products
SET title = 'Template Surat Lamaran Kerja – Akunting / Akuntan',
    short_desc = 'Template surat lamaran untuk posisi Akunting atau Akuntan. Formal dan siap diedit.',
    long_desc = 'Template untuk melamar posisi staf akunting atau akuntan. Isi surat menyoroti pengalaman pembukuan, persediaan, laporan keuangan, dan penguasaan Accurate Online atau Excel.

Ganti data diri dan pengalamanmu, lalu simpan sebagai PDF atau cetak.',
    features = '["File DOCX siap edit di Microsoft Word","Struktur surat lamaran formal","Bagian pengalaman pembukuan dan sistem akuntansi","Daftar lampiran berkas pendukung","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'DOCX',
    file_size = '15 KB'
WHERE id = 'prod_df2b623b'
  AND slug = 'template-surat-lamaran-kerja-posisi-akunting-akuntan-format-word-docx-siap-pakai';

UPDATE products
SET title = 'Template Surat Lamaran Kerja – Security / Keamanan',
    short_desc = 'Template surat lamaran untuk posisi Security atau petugas keamanan. Formal, rapi, dan siap diedit.',
    long_desc = 'Untuk melamar posisi petugas keamanan di perusahaan swasta, kawasan industri, atau pertambangan. Surat menyoroti pengalaman patroli, pengawasan area, CCTV, dan kesiapan kerja shift.

Edit isi surat sesuai pengalamanmu, lalu kirim sebagai PDF atau cetak.',
    features = '["File DOCX siap edit di Microsoft Word","Struktur surat lamaran formal","Bagian pengalaman keamanan dan kesiapan shift","Daftar lampiran berkas pendukung","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'DOCX',
    file_size = '16 KB'
WHERE id = 'prod_27e428b7'
  AND slug = 'template-surat-lamaran-kerja-posisi-security-keamanan-format-word-docx-siap-pakai';

UPDATE products
SET title = 'Template Surat Lamaran Kerja – QC Analyst / Quality Control',
    short_desc = 'Template surat lamaran untuk posisi QC Analyst atau Quality Control. Formal dan mudah diedit.',
    long_desc = 'Cocok untuk melamar posisi analis laboratorium atau quality control di industri pengolahan. Surat menyoroti pengalaman pengujian mutu, analisis kimia, titrasi, dan pengukuran pH.

Sesuaikan dengan pengalamanmu di Microsoft Word, lalu kirim dalam format PDF atau cetak.',
    features = '["File DOCX siap edit di Microsoft Word","Struktur surat lamaran formal","Bagian pengalaman laboratorium dan kompetensi teknis","Daftar lampiran berkas pendukung","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'DOCX',
    file_size = '17 KB'
WHERE id = 'prod_43197d49'
  AND slug = 'template-surat-lamaran-kerja-qc-analyst-quality-control-format-word-docx';

UPDATE products
SET title = 'Template Surat Lamaran Kerja – Senior Technician & Network Engineer',
    short_desc = 'Template surat lamaran untuk posisi Senior Technician dan Network Engineer. Formal dan siap diedit.',
    long_desc = 'Untuk melamar posisi teknisi senior atau network engineer di sektor industri, pertambangan, dan telekomunikasi. Surat menyoroti pengalaman pemeliharaan jaringan, troubleshooting, fiber optic, dan kepatuhan K3.

Edit data diri dan riwayat kerjamu, lalu simpan sebagai PDF atau cetak.',
    features = '["File DOCX siap edit di Microsoft Word","Struktur surat lamaran formal","Bagian pengalaman teknis dan sertifikasi","Daftar lampiran berkas pendukung","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'DOCX',
    file_size = '17 KB'
WHERE id = 'prod_2f78f916'
  AND slug = 'template-surat-lamaran-kerja-senior-technician-network-engineer-format-word-docx-siap-pakai';

UPDATE products
SET title = 'Template Surat Lamaran Magang – Akuntansi & Keuangan',
    short_desc = 'Template surat lamaran magang untuk bidang Akuntansi dan Keuangan. Formal, rapi, dan tinggal diedit.',
    long_desc = 'Dibuat untuk melamar program magang di bidang akuntansi, keuangan, atau perbankan. Surat menonjolkan latar belakang pendidikan, pengalaman praktik, dan penguasaan Excel atau Google Sheets.

Sesuaikan dengan profilmu, lalu simpan sebagai PDF atau cetak.',
    features = '["File DOCX siap edit di Microsoft Word","Struktur surat lamaran magang formal","Bagian pendidikan, pengalaman praktik, dan keahlian","Daftar lampiran berkas pendukung","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'DOCX',
    file_size = '17 KB'
WHERE id = 'prod_365ef549'
  AND slug = 'template-surat-lamaran-magang-kerja-internship-akuntansi-keuangan-format-word-docx-siap-pakai';

UPDATE products
SET title = 'Template Surat Pengunduran Diri / Resign Kerja',
    short_desc = 'Template surat pengunduran diri yang sopan dan profesional sesuai etika kerja.',
    long_desc = 'Template surat resign untuk mengundurkan diri secara profesional. Isinya mencakup tanggal efektif, alasan yang sopan, ucapan terima kasih, dan komitmen menyelesaikan serah terima tugas.

Edit nama, jabatan, dan tanggal sesuai kondisimu, lalu cetak atau kirim sebagai PDF ke atasan dan HRD.',
    features = '["File DOCX siap edit di Microsoft Word","Struktur surat resign formal","Bagian tanggal efektif, ucapan terima kasih, dan serah terima","Siap dicetak atau diekspor ke PDF"]'::jsonb,
    file_format = 'DOCX',
    file_size = '15 KB'
WHERE id = 'prod_9b3d8818'
  AND slug = 'template-surat-pengunduran-diri-surat-resign-kerja-format-word-docx';

UPDATE products
SET title = 'Template CV ATS Friendly Bahasa Inggris – Policy Owner Services (Finance)',
    short_desc = 'Template CV ATS-friendly bahasa Inggris untuk posisi Policy Owner Services di industri keuangan dan asuransi.',
    long_desc = 'Untuk melamar posisi administrasi polis, layanan nasabah, atau operasional keuangan di perusahaan asuransi. Layout rapi dan ramah ATS dengan penekanan pada kompetensi keuangan dan pelayanan.

Ganti isi dengan data dan pengalamanmu di Microsoft Word, lalu simpan sebagai PDF.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip ZIP","Format ATS-friendly","Bagian profil, pengalaman kerja, pendidikan, dan keahlian","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (DOCX + PDF)',
    file_size = '194 KB'
WHERE id = 'prod_38764355'
  AND slug = 'cv-english-policy-owner-services-finance';

UPDATE products
SET title = 'Template CV ATS Friendly – Manager Social Community',
    short_desc = 'Template CV ATS-friendly bahasa Indonesia untuk posisi Manager Social Community.',
    long_desc = 'Dibuat untuk melamar posisi manajerial di yayasan, organisasi sosial, atau perusahaan yang bergerak di bidang komunitas. Layout ramah ATS dengan penekanan pada kepemimpinan, strategi program, dan kemitraan.

Edit sesuai riwayat kerjamu, lalu simpan sebagai PDF.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip ZIP","Format ATS-friendly","Bagian profil, pengalaman kerja, pendidikan, dan keahlian","Ruang untuk pencapaian manajerial","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (DOCX + PDF)',
    file_size = '344 KB'
WHERE id = 'prod_90000859'
  AND slug = 'cv-manager-social-community';

UPDATE products
SET title = 'Template CV ATS Friendly – Mekanik',
    short_desc = 'Template CV ATS-friendly untuk posisi Mekanik di pertambangan, konstruksi, dan industri. Rapi dan mudah diedit.',
    long_desc = 'Dibuat untuk kamu yang melamar posisi Mekanik, baik pemula maupun berpengalaman. Format satu kolom tanpa grafik rumit agar mudah dibaca ATS dan HRD.

Bagian pengalaman kerja, keahlian teknis, pendidikan, dan sertifikasi sudah tersusun sebagai kerangka. Sesuaikan dengan data diri dan pengalamanmu, lalu ekspor ke PDF.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip ZIP","Format ATS-friendly satu kolom","Bagian profil, pengalaman kerja, pendidikan, dan keahlian","Ruang untuk sertifikasi dan pelatihan","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (DOCX + PDF)',
    file_size = '192 KB'
WHERE id = 'prod_1f9c1498'
  AND slug = 'template-cv-ats-friendly-mekanik';

UPDATE products
SET title = 'Template CV ATS Friendly – Operator Wheel Loader',
    short_desc = 'Template CV ATS-friendly untuk posisi Operator Wheel Loader di pertambangan, konstruksi, dan perkebunan.',
    long_desc = 'Untuk melamar posisi operator alat berat, khususnya Wheel Loader. Format CV ramah ATS dengan bagian pengalaman kerja, keahlian teknis, pendidikan, serta sertifikasi dan lisensi.

Edit langsung di Microsoft Word sesuai pengalamanmu, lalu simpan sebagai PDF.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip ZIP","Format ATS-friendly satu kolom","Bagian profil, pengalaman kerja, pendidikan, dan keahlian","Ruang untuk sertifikasi dan lisensi","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (DOCX + PDF)',
    file_size = '209 KB'
WHERE id = 'prod_6d0bcd63'
  AND slug = 'template-cv-ats-friendly-operator-wheel-loader';

UPDATE products
SET title = 'Template CV ATS Friendly Bahasa Inggris – Project Manager',
    short_desc = 'Template CV ATS-friendly bahasa Inggris untuk posisi Project Manager dan Supervisor di pertambangan.',
    long_desc = 'Template siap pakai untuk melamar posisi Project Manager atau Supervisor di sektor pertambangan dan proyek. Formatnya sederhana, mudah dibaca ATS, dan bisa diedit di Microsoft Word.

Ganti isi dengan pengalaman, pencapaian proyek, dan kualifikasimu, lalu ekspor ke PDF.',
    features = '["File DOCX siap edit di Microsoft Word","Format ATS-friendly satu kolom","Bagian profil, pengalaman proyek, pendidikan, dan keahlian","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'DOCX',
    file_size = '151 KB'
WHERE id = 'prod_da429c9f'
  AND slug = 'template-cv-english-project-manager';

UPDATE products
SET title = 'Template CV ATS Friendly Bahasa Inggris – Public Relations, Communication & Government Affairs (V2)',
    short_desc = 'Variasi desain kedua CV ATS-friendly bahasa Inggris untuk bidang PR, komunikasi, dan government affairs.',
    long_desc = 'Pilihan variasi desain untuk melamar posisi kehumasan, komunikasi korporat, government affairs, atau akademisi. Format tanpa foto dengan tata letak profesional dan ramah ATS.

Mencakup contoh ringkasan profil, pengalaman kerja, pendidikan, sertifikasi, dan bagian publikasi buku atau jurnal. Sesuaikan dengan pengalamanmu, lalu ekspor ke PDF.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip ZIP","Format ATS-friendly tanpa foto","Contoh professional summary dan pengalaman PR","Bagian education, certifications, publikasi, dan keahlian","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (DOCX + PDF)',
    file_size = '194 KB'
WHERE id = 'prod_591e7191'
  AND slug = 'template-cv-ats-friendly-english-public-relations-communication-government-affairs-format-word-docx';

UPDATE products
SET title = 'Template CV ATS Friendly – Operator OHT / Dump Truck Pertambangan',
    short_desc = 'Template CV ATS-friendly untuk posisi Operator OHT atau Dump Truck di sektor pertambangan.',
    long_desc = 'Dibuat untuk melamar kerja di perusahaan tambang yang memakai sistem ATS. Layout satu kolom bersih dengan penekanan pada pengalaman lapangan, unit alat berat yang dikuasai, dan kualifikasi K3.

Tersedia contoh ringkasan profil, pengalaman kerja di site proyek, pendidikan, dan keahlian seperti P2H. Edit sesuai pengalamanmu, lalu ekspor ke PDF.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip RAR","Format ATS-friendly satu kolom","Contoh profil dan pengalaman operator tambang","Bagian pendidikan, sertifikasi, dan keahlian teknis","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'RAR (DOCX + PDF)',
    file_size = '185 KB'
WHERE id = 'prod_385cf44d'
  AND slug = 'template-cv-ats-friendly-operator-oht-dump-truck-pertambangan';

UPDATE products
SET title = 'Template CV Magang ATS Friendly – Dinas Lingkungan Hidup',
    short_desc = 'Template CV ATS-friendly bahasa Indonesia untuk melamar posisi magang di Dinas Lingkungan Hidup.',
    long_desc = 'Cocok untuk melamar program internship di instansi atau bidang lingkungan. CV disusun ramah ATS dengan bagian pengalaman kerja atau organisasi, pendidikan, serta hard skills dan soft skills.

Sesuaikan isi dengan pengalaman dan kompetensimu di Microsoft Word, lalu simpan sebagai PDF.',
    features = '["File DOCX dan panduan pengisian PDF dalam arsip ZIP","Format ATS-friendly","Bagian pengalaman, pendidikan, dan keahlian","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (DOCX + PDF)',
    file_size = '444 KB'
WHERE id = 'prod_f9814378'
  AND slug = 'template-cv-magang-ats-friendly-bahasa-indonesia';

UPDATE products
SET title = 'Template CV PPT Basic – Inventory Control / Warehouse / Logistik',
    short_desc = 'Template CV PowerPoint untuk bidang inventory control, warehouse, dan logistik. Mudah diedit dan siap dikirim.',
    long_desc = 'Untuk melamar posisi operasional gudang, inventory control, atau logistik. Kamu bisa mengedit teks, warna, font, dan foto lewat Microsoft PowerPoint tanpa software desain tambahan.

Sudah ada contoh ringkasan profil, pengalaman kerja, pendidikan, dan keahlian yang relevan dengan gudang. Sesuaikan dengan pengalamanmu, lalu simpan sebagai PDF.',
    features = '["File PowerPoint (PPTX) dan panduan pengisian PDF dalam arsip RAR","Bisa diedit di Microsoft PowerPoint","Contoh profil, pengalaman kerja, dan pendidikan","Bagian hard skills dan soft skills","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'RAR (PPTX + PDF)',
    file_size = '657 KB'
WHERE id = 'prod_004c224d'
  AND slug = 'template-cv-ppt-basic-inventory-control-warehouse-logistik-edit-via-powerpoint';

UPDATE products
SET title = 'Template CV PPT Basic – Lulusan SMA/SMK',
    short_desc = 'Template CV PowerPoint minimalis untuk lulusan SMA/SMK dan fresh graduate. Mudah diedit tanpa software desain.',
    long_desc = 'Cocok untuk kamu yang baru lulus SMA/SMK dan ingin membuat CV yang rapi. Layout-nya menonjolkan pendidikan, pengalaman organisasi, dan keahlian utama.

Edit teks, warna, dan foto lewat Microsoft PowerPoint, lalu simpan sebagai PDF untuk dikirim ke job portal atau email.',
    features = '["File PowerPoint (PPTX) dan panduan pengisian PDF dalam arsip RAR","Bisa diedit di Microsoft PowerPoint","Contoh profil, pendidikan, dan pengalaman organisasi","Bagian soft skills dan hard skills","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'RAR (PPTX + PDF)',
    file_size = '1,1 MB'
WHERE id = 'prod_6865bb8a'
  AND slug = 'template-cv-ppt-basic-lulusan-sma-smk-edit-via-powerpoint';

UPDATE products
SET title = 'Template CV PPT Basic – Lulusan SMA/SMK (Versi 2)',
    short_desc = 'Variasi kedua template CV PowerPoint minimalis untuk lulusan SMA/SMK dan fresh graduate.',
    long_desc = 'Pilihan desain kedua untuk kamu yang baru lulus SMA/SMK. Susunannya tetap ringkas dan menonjolkan pendidikan, pengalaman organisasi, serta keahlian utama.

Teks, warna, dan foto bisa diedit lewat Microsoft PowerPoint. Sesuaikan dengan data dirimu, lalu simpan sebagai PDF.',
    features = '["File PowerPoint (PPTX) dan panduan pengisian PDF dalam arsip RAR","Bisa diedit di Microsoft PowerPoint","Contoh profil, pendidikan, dan pengalaman organisasi","Bagian soft skills dan hard skills","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'RAR (PPTX + PDF)',
    file_size = '451 KB'
WHERE id = 'prod_523a1ea5'
  AND slug = 'template-cv-ppt-basic-lulusan-sma-smk-versi-2-edit-via-powerpoint';

UPDATE products
SET title = 'Template CV PPT Basic – Operator Alat Berat / ADT / Pertambangan',
    short_desc = 'Template CV PowerPoint untuk Operator Alat Berat, ADT, dan pertambangan. Mudah diedit dan siap dikirim.',
    long_desc = 'Dirancang untuk melamar posisi operator alat berat di pertambangan, konstruksi, atau proyek. Template membantu menonjolkan pengalaman lapangan, jenis unit yang dikuasai, dan kualifikasi K3.

Edit teks, warna, dan foto di Microsoft PowerPoint, lalu sesuaikan dengan data serta pengalamanmu sebelum diekspor ke PDF.',
    features = '["File PowerPoint (PPTX) dan panduan pengisian PDF dalam arsip RAR","Bisa diedit di Microsoft PowerPoint","Contoh profil dan pengalaman kerja lapangan","Bagian pendidikan, SIM, dan keahlian teknis","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'RAR (PPTX + PDF)',
    file_size = '647 KB'
WHERE id = 'prod_24d4dade'
  AND slug = 'template-cv-ppt-basic-operator-alat-berat-adt-pertambangan-edit-via-powerpoint';

UPDATE products
SET title = 'Template CV PPT Basic – Pengalaman Kerja / Semua Peran',
    short_desc = 'Template CV PowerPoint untuk pelamar berpengalaman dengan riwayat kerja panjang di berbagai bidang.',
    long_desc = 'Untuk kamu yang punya banyak pengalaman kerja dan butuh ruang untuk menuliskan semuanya dengan rapi. Susunan template memberi tempat bagi riwayat pekerjaan, deskripsi tugas, dan pencapaian dari beberapa perusahaan.

Edit lewat Microsoft PowerPoint, ganti isi dengan pengalamanmu, lalu simpan sebagai PDF.',
    features = '["File PowerPoint (PPTX) dan panduan pengisian PDF dalam arsip RAR","Bisa diedit di Microsoft PowerPoint","Bagian profil dan riwayat kerja multi-perusahaan","Bagian pendidikan, keahlian, dan kontak","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'RAR (PPTX + PDF)',
    file_size = '742 KB'
WHERE id = 'prod_bbbcdfc1'
  AND slug = 'template-cv-ppt-basic-pengalaman-kerja-all-roles-edit-via-powerpoint';

UPDATE products
SET title = 'Template CV Kreatif Profesional – Bahasa Indonesia',
    short_desc = 'Template CV kreatif bahasa Indonesia berbasis PowerPoint untuk melamar kerja di berbagai bidang.',
    long_desc = 'Template CV kreatif siap pakai yang bisa diedit lewat Microsoft PowerPoint. Cocok untuk kamu yang ingin tampil beda tanpa mengorbankan kerapian informasi.

Ganti teks dan data diri sesuai pengalamanmu, lalu simpan sebagai PDF untuk dikirim ke HRD.',
    features = '["File PowerPoint (PPTX) dalam arsip ZIP","Bisa diedit di Microsoft PowerPoint","Layout visual yang rapi dan profesional","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'ZIP (PPTX)',
    file_size = '2 MB'
WHERE id = 'prod_04f7543c'
  AND slug = 'cv-kreatif-profesional-siap-dipakai-untuk-apply-kerja';

UPDATE products
SET title = 'Template CV Kreatif (EN) – Finance & Accounting',
    short_desc = 'Template CV kreatif bahasa Inggris format PowerPoint untuk posisi Finance & Accounting.',
    long_desc = 'Dibuat untuk melamar posisi di bidang keuangan, akuntansi, perbankan, atau audit dengan tampilan yang lebih visual. Edit tata letak, warna, dan teks lewat Microsoft PowerPoint.

Tersedia contoh profil profesional, riwayat kerja, pendidikan, pelatihan, serta hard skills dan soft skills di bidang keuangan. Sesuaikan dengan pengalamanmu, lalu simpan sebagai PDF.',
    features = '["File PowerPoint (PPTX) siap edit","Desain visual untuk profil keuangan dan akuntansi","Contoh pengalaman kerja, pendidikan, dan pelatihan","Bagian hard skills dan soft skills","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'PPTX',
    file_size = '2,9 MB'
WHERE id = 'prod_f06565ac'
  AND slug = 'template-cv-kreatif-en-posisi-finance-accounting-keuangan-format-powerpoint-ppt-siap-pakai-edit';

UPDATE products
SET title = 'Template CV Kreatif – Customer Care / Customer Service / Banking',
    short_desc = 'Template CV kreatif format PowerPoint untuk posisi Customer Care, customer service, dan perbankan.',
    long_desc = 'Untuk melamar posisi layanan pelanggan di bank, perusahaan keuangan, rumah sakit, atau layanan jasa lain. Template menonjolkan pengalaman transaksi, penanganan keluhan, dan pelayanan sesuai standar operasional.

Edit teks dan data diri di Microsoft PowerPoint, lalu ekspor ke PDF.',
    features = '["File PowerPoint (PPTX) siap edit","Desain visual untuk posisi layanan pelanggan dan perbankan","Contoh pengalaman kerja dan pendidikan","Bagian hard skills dan soft skills","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'PPTX',
    file_size = '2 MB'
WHERE id = 'prod_f70a73d5'
  AND slug = 'template-cv-kreatif-posisi-customer-care-customer-service-banking-format-powerpoint-ppt-siap-pakai-edit';

UPDATE products
SET title = 'Template CV Kreatif – Field Account Officer / Kasir / Admin',
    short_desc = 'Template CV kreatif format PowerPoint untuk posisi Field Account Officer, kasir, dan admin.',
    long_desc = 'Untuk melamar posisi lapangan, ritel, kasir, atau administrasi. Template visual ini menyoroti pengalaman penagihan, transaksi kasir, administrasi, dan pencapaian target.

Tersedia contoh pengalaman kerja, organisasi, pendidikan, serta hard skills dan soft skills. Edit di Microsoft PowerPoint sesuai profilmu, lalu simpan sebagai PDF.',
    features = '["File PowerPoint (PPTX) siap edit","Desain visual untuk posisi lapangan, ritel, dan admin","Contoh pengalaman kerja dan organisasi","Bagian pendidikan dan keahlian","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'PPTX',
    file_size = '2,1 MB'
WHERE id = 'prod_c54376f0'
  AND slug = 'template-cv-kreatif-posisi-field-account-officer-kasir-admin-format-powerpoint-ppt-siap-pakai-edit';

UPDATE products
SET title = 'Template CV Kreatif – Fire & Safety Technician / K3',
    short_desc = 'Template CV kreatif format PowerPoint untuk posisi Fire & Safety Technician dan K3.',
    long_desc = 'Dirancang untuk melamar posisi keselamatan kerja, penanggulangan kebakaran, atau proteksi gedung. Template menyoroti pengalaman kedaruratan, perawatan sistem proteksi, dan sertifikasi K3.

Tersedia contoh riwayat kerja, pendidikan, sertifikasi, penghargaan, serta keahlian teknis. Sesuaikan dengan pengalamanmu di Microsoft PowerPoint, lalu ekspor ke PDF.',
    features = '["File PowerPoint (PPTX) siap edit","Desain visual untuk posisi Fire & Safety dan K3","Contoh pengalaman kerja, pendidikan, dan sertifikasi","Bagian penghargaan dan keahlian","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'PPTX',
    file_size = '2,7 MB'
WHERE id = 'prod_1425f50c'
  AND slug = 'template-cv-kreatif-posisi-fire-safety-technician-pemadam-kebakaran-k3-format-powerpoint-ppt-siap-pakai-edit';

UPDATE products
SET title = 'Template CV Kreatif – Operator Dump Truck 10 Roda / Alat Berat',
    short_desc = 'Template CV kreatif format PowerPoint untuk posisi Operator Dump Truck dan alat berat di pertambangan.',
    long_desc = 'Untuk melamar posisi operator dump truck atau alat berat di pertambangan dan konstruksi. Template menyoroti pengalaman mengoperasikan unit, inspeksi harian, dan kepatuhan K3.

Tersedia contoh pengalaman kerja, pendidikan, organisasi, sertifikasi, serta keahlian teknis. Edit di Microsoft PowerPoint sesuai pengalamanmu, lalu simpan sebagai PDF.',
    features = '["File PowerPoint (PPTX) siap edit","Desain visual untuk operator dump truck dan alat berat","Contoh pengalaman kerja dan organisasi","Bagian pendidikan, sertifikasi, dan keahlian","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'PPTX',
    file_size = '2,7 MB'
WHERE id = 'prod_360209a0'
  AND slug = 'template-cv-kreatif-posisi-operator-dump-truck-10-roda-alat-berat-pertambangan-format-powerpoint-ppt-siap-pakai-edit';

UPDATE products
SET title = 'Template CV Kreatif – Operator Excavator & Alat Berat',
    short_desc = 'Template CV kreatif format PowerPoint untuk posisi Operator Excavator dan alat berat.',
    long_desc = 'Dibuat untuk melamar posisi operator excavator di pertambangan, konstruksi, atau proyek. Template menonjolkan pengalaman pengoperasian unit, inspeksi harian, perawatan alat, dan keselamatan kerja.

Tersedia contoh pengalaman kerja, pendidikan, serta kolom SIM dan sertifikasi. Edit di Microsoft PowerPoint, lalu simpan sebagai PDF.',
    features = '["File PowerPoint (PPTX) siap edit","Desain visual untuk operator excavator dan alat berat","Contoh pengalaman kerja lapangan","Bagian pendidikan, SIM, sertifikasi, dan keahlian","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'PPTX',
    file_size = '3 MB'
WHERE id = 'prod_3046d81c'
  AND slug = 'template-cv-kreatif-posisi-operator-excavator-alat-berat-format-powerpoint-ppt-siap-pakai-edit';

UPDATE products
SET title = 'Template CV Kreatif – Staf Administrasi / Fresh Graduate / Kantor Desa',
    short_desc = 'Template CV kreatif format PowerPoint untuk posisi staf administrasi dan fresh graduate.',
    long_desc = 'Cocok untuk melamar posisi administrasi perkantoran, pelayanan publik, atau staf kantor sebagai fresh graduate. Template menonjolkan pengalaman magang, organisasi, dan kemampuan administrasi.

Contoh isinya mencakup pengalaman magang di kantor desa atau instansi, pendidikan, serta hard skills dan soft skills. Edit di Microsoft PowerPoint, lalu ekspor ke PDF.',
    features = '["File PowerPoint (PPTX) siap edit","Desain visual untuk fresh graduate dan staf administrasi","Contoh pengalaman magang dan organisasi","Bagian pendidikan dan keahlian","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'PPTX',
    file_size = '2,6 MB'
WHERE id = 'prod_427bcd48'
  AND slug = 'template-cv-kreatif-posisi-staf-administrasi-fresh-graduate-kantor-desa-format-powerpoint-ppt-siap-pakai-edit';

UPDATE products
SET title = 'Template CV Kreatif – Team Leader & Retail Management',
    short_desc = 'Template CV kreatif format PowerPoint untuk posisi Team Leader dan retail management.',
    long_desc = 'Dibuat untuk melamar posisi team leader, supervisor, atau manajemen ritel. Template menyoroti pengalaman kepemimpinan, manajemen stok, dan pengembangan tim.

Tersedia contoh riwayat kerja dari crew store hingga stockroom, pendidikan, pencapaian karier, serta hard skills dan soft skills. Edit di Microsoft PowerPoint, lalu simpan sebagai PDF.',
    features = '["File PowerPoint (PPTX) siap edit","Desain visual untuk posisi retail dan manajerial","Contoh riwayat kerja dan pencapaian karier","Bagian pendidikan dan keahlian","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'PPTX',
    file_size = '2,6 MB'
WHERE id = 'prod_a7c8bca2'
  AND slug = 'template-cv-kreatif-posisi-team-leader-retail-management-format-powerpoint-ppt-siap-pakai-edit';

UPDATE products
SET title = 'Template CV PPT Kreatif V2 – Perkebunan / Asisten Afdeling',
    short_desc = 'Template CV kreatif format PowerPoint untuk bidang perkebunan dan posisi Asisten Afdeling.',
    long_desc = 'Pilihan variasi desain untuk melamar di perkebunan kelapa sawit, pertanian, atau posisi Asisten Afdeling. Template menyoroti pengalaman manajerial lapangan, pengelolaan afdeling, nursery, TBM, dan TM.

Tersedia contoh profil, riwayat jabatan, pendidikan, organisasi, serta keahlian teknis. Edit di Microsoft PowerPoint, lalu simpan sebagai PDF.',
    features = '["File PowerPoint (PPTX) siap edit","Desain visual untuk sektor perkebunan dan pertanian","Contoh profil, riwayat jabatan, dan pendidikan","Bagian organisasi dan keahlian teknis","Siap diekspor ke PDF"]'::jsonb,
    file_format = 'PPTX',
    file_size = '2,8 MB'
WHERE id = 'prod_bb18862c'
  AND slug = 'template-cv-ppt-kreatif-v2-perkebunan-asisten-afdeling-pertanian-edit-via-powerpoint';

UPDATE products
SET title = 'Lembar Kerja Anak – Gunting dan Tempel Organ Tubuh',
    short_desc = 'Lembar kerja anak siap cetak untuk aktivitas menggunting dan menempel organ tubuh sambil mengenal anatomi dasar.',
    long_desc = 'Aktivitas gunting dan tempel untuk anak TK dan SD awal. Anak belajar mengenal organ tubuh seperti jantung, paru-paru, otak, usus, lambung, dan hati sambil melatih motorik halus.

File PDF siap dicetak berulang kali untuk belajar di rumah, sekolah, atau homeschooling.',
    features = '["1 file PDF siap cetak","Aktivitas gunting dan tempel organ tubuh","Kolom identitas siswa","Petunjuk pengerjaan untuk anak dan orang tua"]'::jsonb,
    file_format = 'PDF',
    file_size = '2,4 MB'
WHERE id = 'prod_b3afcbb8'
  AND slug = 'template-lembar-kerja-anak-aktivitas-gunting-dan-tempel-organ-tubuh-format-pdf-siap-cetak';

UPDATE products
SET title = 'Lembar Kerja Anak – Buah di Tokoku! Gunting dan Tempel',
    short_desc = 'Lembar kerja anak siap cetak untuk menggunting keranjang buah dan menempelkannya di rak toko.',
    long_desc = 'Aktivitas gunting dan tempel bertema toko buah untuk anak usia dini. Anak menggunting kotak keranjang buah lalu menempelkannya dengan rapi di rak toko.

File PDF siap dicetak berulang kali untuk pembelajaran di rumah, TK, PAUD, atau sekolah dasar awal.',
    features = '["1 file PDF siap cetak","Ilustrasi rak toko dan aneka keranjang buah","Pola gunting dengan garis putus-putus","Petunjuk pengerjaan yang jelas"]'::jsonb,
    file_format = 'PDF',
    file_size = '1,3 MB'
WHERE id = 'prod_6402d008'
  AND slug = 'template-lembar-kerja-anak-buah-di-tokoku-gunting-dan-tempel-keranjang-buah-format-pdf-siap-cetak';

UPDATE products
SET title = 'Lembar Kerja Anak – Fruits Matching / Mencocokkan Buah',
    short_desc = 'Lembar kerja anak siap cetak untuk aktivitas mencocokkan gambar buah-buahan dalam dua bahasa.',
    long_desc = 'Lembar kerja untuk melatih kemampuan kognitif, daya ingat, dan ketelitian anak usia dini. Anak mencocokkan gambar buah dengan pasangannya melalui judul dua bahasa Indonesia dan Inggris.

File PDF siap dicetak berulang kali untuk latihan di rumah, sekolah, atau homeschooling.',
    features = '["1 file PDF siap cetak","Aktivitas mencocokkan gambar buah","Judul dua bahasa Indonesia dan Inggris","Kolom identitas siswa dan petunjuk pengerjaan"]'::jsonb,
    file_format = 'PDF',
    file_size = '1,2 MB'
WHERE id = 'prod_676ce3ae'
  AND slug = 'template-lembar-kerja-anak-fruits-matching-mencocokkan-buah-buahan-format-pdf-siap-cetak';

UPDATE products
SET title = 'Lembar Kerja Anak – Gambarlah Biji Semangka',
    short_desc = 'Lembar kerja anak siap cetak untuk latihan berhitung dan menggambar biji semangka sesuai angka.',
    long_desc = 'Aktivitas berhitung yang dikemas dengan menggambar biji semangka. Anak mengenali angka lalu menggambar biji sesuai jumlah yang diminta, sekaligus melatih motorik halus.

File PDF siap dicetak berulang kali untuk latihan di rumah, TK, PAUD, atau sekolah dasar awal.',
    features = '["1 file PDF siap cetak","Variasi soal angka 2 sampai 7","Ilustrasi potongan semangka","Petunjuk pengerjaan yang jelas"]'::jsonb,
    file_format = 'PDF',
    file_size = '27 KB'
WHERE id = 'prod_0f9e9660'
  AND slug = 'template-lembar-kerja-anak-gambarlah-biji-semangka-counting-drawing-worksheet-format-pdf-siap-cetak';

UPDATE products
SET title = 'Lembar Kerja Anak – Hitung dan Lingkari Jumlah Buah',
    short_desc = 'Lembar kerja anak siap cetak untuk menghitung jumlah buah lalu melingkari angka yang benar.',
    long_desc = 'Latihan berhitung dasar untuk anak usia dini. Anak menghitung gambar buah-buahan lalu melingkari angka yang sesuai dari pilihan yang tersedia.

Tersedia sembilan variasi soal dengan ilustrasi buah yang mudah dikenali. File PDF siap dicetak berulang kali untuk belajar di rumah atau sekolah.',
    features = '["1 file PDF siap cetak","9 variasi soal hitung dan lingkari","Ilustrasi aneka buah","Kolom identitas siswa dan petunjuk pengerjaan"]'::jsonb,
    file_format = 'PDF',
    file_size = '65 KB'
WHERE id = 'prod_f79be74b'
  AND slug = 'template-lembar-kerja-anak-hitung-dan-lingkari-jumlah-buah-counting-worksheet-format-pdf-siap-cetak';

UPDATE products
SET title = 'Lembar Kerja Anak – Keahlian Menggunting',
    short_desc = 'Lembar kerja anak siap cetak untuk latihan menggunting mengikuti garis putus-putus.',
    long_desc = 'Lembar kerja untuk melatih motorik halus, konsentrasi, dan koordinasi tangan dan mata. Anak menggunting mengikuti pola garis putus-putus dengan hati-hati.

File PDF siap dicetak berulang kali untuk kegiatan pra-sekolah, tugas kelas, atau homeschooling.',
    features = '["1 file PDF siap cetak","Pola garis latihan menggunting","Instruksi pengerjaan yang jelas","Cocok untuk TK, PAUD, dan SD awal"]'::jsonb,
    file_format = 'PDF',
    file_size = '65 KB'
WHERE id = 'prod_ac24b2a1'
  AND slug = 'template-lembar-kerja-anak-keahlian-menggunting-fine-motor-skills-worksheet-format-pdf-siap-cetak';

UPDATE products
SET title = 'Lembar Kerja Anak – Menghitung Jumlah Buah',
    short_desc = 'Lembar kerja anak siap cetak untuk latihan berhitung jumlah buah.',
    long_desc = 'Latihan berhitung dasar dengan ilustrasi buah-buahan yang ceria. Anak mengamati gambar, menghitung jumlah objek, lalu menuliskan hasilnya.

File PDF siap dicetak berulang kali untuk latihan di rumah, sekolah, atau homeschooling.',
    features = '["1 file PDF siap cetak","Variasi soal menghitung gambar buah","Ilustrasi buah yang mudah dikenali","Petunjuk pengerjaan untuk anak dan orang tua"]'::jsonb,
    file_format = 'PDF',
    file_size = '94 KB'
WHERE id = 'prod_e3261abc'
  AND slug = 'template-lembar-kerja-anak-menghitung-jumlah-buah-math-worksheet-format-pdf-siap-cetak';

UPDATE products
SET title = 'Lembar Kerja Anak – Menulis Nominal Uang dan Terbilang',
    short_desc = 'Lembar kerja anak siap cetak untuk latihan menulis nominal uang Rupiah dan bentuk terbilangnya.',
    long_desc = 'Latihan mengenal nilai mata uang Rupiah. Anak menuliskan bentuk terbilang dari berbagai nominal mulai Rp1.200 hingga Rp10.000.

Tersedia delapan variasi soal dengan kolom identitas siswa. File PDF siap dicetak berulang kali untuk belajar di rumah atau sekolah.',
    features = '["1 file PDF siap cetak","8 variasi soal nominal Rp1.200 sampai Rp10.000","Kolom identitas siswa","Petunjuk pengerjaan yang jelas"]'::jsonb,
    file_format = 'PDF',
    file_size = '874 KB'
WHERE id = 'prod_5baeb65b'
  AND slug = 'template-lembar-kerja-anak-menulis-nominal-uang-terbilang-format-pdf-desain-siap-cetak';

UPDATE products
SET title = 'Lembar Kerja Anak – Penjualan dan Penjumlahan Uang Rupiah',
    short_desc = 'Lembar kerja anak siap cetak untuk latihan penjumlahan uang Rupiah.',
    long_desc = 'Latihan berhitung dengan gambar pecahan uang Rupiah dari Rp1.000 hingga Rp100.000. Anak menjumlahkan nominal pada setiap soal penjualan.

File PDF siap dicetak berulang kali untuk pembelajaran tambahan, tugas rumah, atau homeschooling.',
    features = '["1 file PDF siap cetak","6 soal penjumlahan nominal Rupiah","Ilustrasi pecahan uang Rp1.000 sampai Rp100.000","Kolom identitas siswa dan petunjuk pengerjaan"]'::jsonb,
    file_format = 'PDF',
    file_size = '1,3 MB'
WHERE id = 'prod_0622bfa1'
  AND slug = 'template-lembar-kerja-anak-penjualan-penjumlahan-uang-rupiah-format-pdf-desain-siap-cetak';

UPDATE products
SET title = 'Lembar Kerja Anak – Peta Tubuh dan Organ Tubuh Manusia',
    short_desc = 'Lembar kerja anak siap cetak untuk mencocokkan gambar organ tubuh dengan letaknya pada peta tubuh manusia.',
    long_desc = 'Aktivitas sains dasar untuk mengenal bagian tubuh dan organ seperti otak, paru-paru, jantung, hati, lambung, dan usus. Anak menghubungkan gambar organ dengan posisi yang benar pada diagram tubuh.

File PDF siap dicetak berulang kali untuk belajar di rumah, sekolah, atau homeschooling.',
    features = '["1 file PDF siap cetak","Diagram peta tubuh manusia","Bank ilustrasi organ tubuh","Kolom identitas siswa dan petunjuk pengerjaan"]'::jsonb,
    file_format = 'PDF',
    file_size = '340 KB'
WHERE id = 'prod_2402f4d5'
  AND slug = 'template-lembar-kerja-anak-peta-tubuh-dan-organ-tubuh-manusia-format-pdf-desain-siap-cetak';

COMMIT;
