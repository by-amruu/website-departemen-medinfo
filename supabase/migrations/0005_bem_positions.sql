-- ============================================================================
-- 0005_bem_positions.sql
-- - Perbarui pilihan jabatan katalog Anggota BEM:
--   tambah Bendahara Kabinet, Sekretaris Kabinet, Menteri Dalam Negeri,
--   Menteri Luar Negeri, Menteri UKM; hapus Anggota BEM.
-- - Data lama yang berjabatan 'ANGGOTA' dikosongkan (NULL) supaya tidak
--   terhapus dan bisa dipilih ulang jabatannya lewat halaman Anggota BEM.
-- Jalankan di SQL Editor Supabase setelah 0003_bem_members_and_cleanup.sql.
-- ============================================================================

alter table public.medinfo_bem_members
  drop constraint if exists medinfo_bem_members_position_check;

alter table public.medinfo_bem_members
  alter column position drop not null;

update public.medinfo_bem_members
set position = null
where position = 'ANGGOTA';

alter table public.medinfo_bem_members
  add constraint medinfo_bem_members_position_check
  check (
    position is null
    or position in (
      'PRESMA',
      'WAPRESMA',
      'KADEP',
      'BENDAHARA_KABINET',
      'SEKRETARIS_KABINET',
      'MENTERI_DALAM_NEGERI',
      'MENTERI_LUAR_NEGERI',
      'MENTERI_UKM'
    )
  );
