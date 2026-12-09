"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/phone-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RiAddLine, RiDeleteBinLine, RiEditLine } from "react-icons/ri";
import { toast } from "@/components/ui/toast";
import {
  createUserAccountInDb,
  updateUserAccountInDb,
  toggleUserAccountStatusInDb,
  deleteUserAccountInDb,
} from "@/lib/supabaseService";
import type { UserProfile } from "@/types";

interface PertaminaAccountsSectionProps {
  usersList: UserProfile[];
  currentUserId?: string | null;
  onRefresh: () => Promise<void> | void;
}

export function PertaminaAccountsSection({
  usersList,
  currentUserId,
  onRefresh,
}: PertaminaAccountsSectionProps) {
  const [userSearch, setUserSearch] = React.useState("");
  const [userRoleFilter, setUserRoleFilter] = React.useState<string>("all");
  const [createUserOpen, setCreateUserOpen] = React.useState(false);
  const [submittingUser, setSubmittingUser] = React.useState(false);
  const [newUserForm, setNewUserForm] = React.useState({
    nama_lengkap: "",
    email: "",
    no_telepon: "",
    role: "Agent" as "Agent" | "Outlet" | "Konsumen" | "Pertamina",
    password: "",
  });

  const [editingUser, setEditingUser] = React.useState<UserProfile | null>(null);
  const [editUserForm, setEditUserForm] = React.useState({
    nama_lengkap: "",
    email: "",
    no_telepon: "",
    role: "Agent" as "Agent" | "Outlet" | "Konsumen" | "Pertamina",
    is_active: true,
  });
  const [submittingEditUser, setSubmittingEditUser] = React.useState(false);

  const [userToDelete, setUserToDelete] = React.useState<UserProfile | null>(null);
  const [deletingUser, setDeletingUser] = React.useState(false);
  const [togglingUserId, setTogglingUserId] = React.useState<string | null>(null);

  const filteredUsers = React.useMemo(() => {
    return usersList.filter((u) => {
      const q = userSearch.toLowerCase();
      const matchesSearch =
        !userSearch ||
        (u.nama_lengkap || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.no_telepon || "").toLowerCase().includes(q);
      const matchesRole =
        userRoleFilter === "all" ||
        (u.role || "").toLowerCase() === userRoleFilter.toLowerCase();
      return matchesSearch && matchesRole;
    });
  }, [usersList, userSearch, userRoleFilter]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.nama_lengkap.trim() || !newUserForm.email.trim()) {
      toast.error("Validasi Gagal", "Nama lengkap dan email wajib diisi.");
      return;
    }
    setSubmittingUser(true);
    try {
      const res = await createUserAccountInDb({
        nama_lengkap: newUserForm.nama_lengkap.trim(),
        email: newUserForm.email.trim(),
        no_telepon: newUserForm.no_telepon.trim(),
        role: newUserForm.role,
        password: newUserForm.password.trim() || undefined,
        is_active: true,
      });
      if (!res.success) {
        toast.error("Gagal Membuat Akun", res.error || "Terjadi kesalahan.");
      } else {
        toast.success(
          "Akun Berhasil Dibuat",
          `Pengguna ${newUserForm.nama_lengkap} (${newUserForm.role}) berhasil ditambahkan.`
        );
        setCreateUserOpen(false);
        setNewUserForm({
          nama_lengkap: "",
          email: "",
          no_telepon: "",
          role: "Agent",
          password: "",
        });
        await onRefresh();
      }
    } catch (err: unknown) {
      toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmittingUser(false);
    }
  };

  const handleOpenEditUser = (u: UserProfile) => {
    if (currentUserId && String(u.id) === String(currentUserId)) {
      toast.error(
        "Tindakan Ditolak",
        "Pengeditan akun sendiri dilakukan melalui menu Pengaturan Akun."
      );
      return;
    }
    setEditingUser(u);
    setEditUserForm({
      nama_lengkap: u.nama_lengkap || "",
      email: u.email || "",
      no_telepon: u.no_telepon || "",
      role: (u.role as "Agent" | "Outlet" | "Konsumen" | "Pertamina") || "Agent",
      is_active: u.is_active !== false,
    });
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSubmittingEditUser(true);
    try {
      const res = await updateUserAccountInDb({
        id: editingUser.id,
        nama_lengkap: editUserForm.nama_lengkap.trim(),
        email: editUserForm.email.trim(),
        no_telepon: editUserForm.no_telepon.trim(),
        role: editUserForm.role,
        is_active: editUserForm.is_active,
      });
      if (!res.success) {
        toast.error("Gagal Memperbarui Akun", res.error || "Terjadi kesalahan.");
      } else {
        toast.success(
          "Akun Berhasil Diperbarui",
          `Data pengguna ${editUserForm.nama_lengkap} berhasil disimpan.`
        );
        setEditingUser(null);
        await onRefresh();
      }
    } catch (err: unknown) {
      toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmittingEditUser(false);
    }
  };

  const handleToggleUserStatus = async (u: UserProfile) => {
    if (currentUserId && String(u.id) === String(currentUserId)) {
      toast.error(
        "Tindakan Ditolak",
        "Anda tidak dapat menonaktifkan akun yang sedang aktif digunakan."
      );
      return;
    }
    const nextStatus = u.is_active === false ? true : false;
    setTogglingUserId(String(u.id));
    try {
      const res = await toggleUserAccountStatusInDb(
        String(u.id),
        nextStatus,
        u.nama_lengkap || "Pengguna"
      );
      if (res.success) {
        toast.success(
          "Status Akun Diperbarui",
          `Akun ${u.nama_lengkap} kini berstatus ${nextStatus ? "Aktif" : "Nonaktif"}.`
        );
        await onRefresh();
      } else {
        toast.error("Gagal Mengubah Status", res.error || "Terjadi kesalahan.");
      }
    } catch (err: unknown) {
      toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setTogglingUserId(null);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;
    if (currentUserId && String(userToDelete.id) === String(currentUserId)) {
      toast.error(
        "Tindakan Ditolak",
        "Anda tidak dapat menghapus akun yang sedang Anda gunakan."
      );
      setUserToDelete(null);
      return;
    }
    setDeletingUser(true);
    try {
      const res = await deleteUserAccountInDb(
        String(userToDelete.id),
        userToDelete.nama_lengkap || "Pengguna"
      );
      if (res.success) {
        toast.success(
          "Akun Berhasil Dihapus",
          `Akun ${userToDelete.nama_lengkap} telah dihapus dari sistem.`
        );
        setUserToDelete(null);
        await onRefresh();
      } else {
        toast.error("Gagal Menghapus Akun", res.error || "Terjadi kesalahan.");
      }
    } catch (err: unknown) {
      toast.error("Gagal", err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setDeletingUser(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs overflow-hidden flex flex-col">
      <div className="p-5 border-b border-[#EAECF0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-base text-[#1D2939]">
            Daftar Akun Pengguna Sistem ({filteredUsers.length} Akun)
          </h3>
          <p className="text-xs text-slate-500">
            Manajemen hak akses, aktivasi status, dan pengelolaan akun pengguna sistem.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => setCreateUserOpen(true)}
          className="bg-[#0037B8] hover:bg-[#002D9C] text-white text-xs font-bold rounded-xl h-8 gap-1.5 w-fit"
        >
          <RiAddLine className="size-4" /> Tambah Akun
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="p-3.5 bg-slate-50 border-b border-[#EAECF0] flex flex-col sm:flex-row items-center gap-2">
        <Input
          value={userSearch}
          onChange={(e) => setUserSearch(e.target.value)}
          placeholder="Cari nama, email, no HP..."
          className="w-full sm:w-64 h-8 text-xs bg-white rounded-lg"
        />
        <Select
          value={userRoleFilter}
          onValueChange={(v) => v && setUserRoleFilter(v)}
        >
          <SelectTrigger className="w-full sm:w-40 h-8 text-xs bg-white rounded-lg">
            <SelectValue>
              {userRoleFilter === "all" ? "Semua Peran" : userRoleFilter}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Peran</SelectItem>
            <SelectItem value="Pertamina">Pertamina</SelectItem>
            <SelectItem value="Agent">Agent</SelectItem>
            <SelectItem value="Outlet">Outlet</SelectItem>
            <SelectItem value="Konsumen">Konsumen</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="w-full min-w-0 max-w-full overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#F9FAFB]">
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Pengguna & Kontak
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Email
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Peran (Role)
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Status
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase text-right">
                Aksi
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center py-8 text-xs text-slate-400"
                >
                  Tidak ada akun pengguna yang sesuai dengan filter pencarian.
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((u) => {
                const isActive = u.is_active !== false;
                const isSelf = Boolean(
                  currentUserId && String(u.id) === String(currentUserId)
                );
                return (
                  <TableRow key={u.id} className="text-xs">
                    <TableCell>
                      <div className="font-bold text-[#1D2939] flex items-center gap-1.5">
                        {u.nama_lengkap || "Pengguna"}
                        {isSelf && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-50 text-[#0037B8] border border-blue-200">
                            Anda
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {u.no_telepon || "-"}
                      </div>
                    </TableCell>
                    <TableCell className="text-slate-600 font-mono">
                      {u.email}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="text-[10px] font-bold uppercase"
                      >
                        {u.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {isActive ? (
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                          Aktif
                        </Badge>
                      ) : (
                        <Badge className="bg-red-50 text-red-600 border-red-200 text-[10px] font-bold">
                          Nonaktif
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isSelf}
                          onClick={() => handleOpenEditUser(u)}
                          title={
                            isSelf
                              ? "Edit profil akun Anda melalui Pengaturan Akun"
                              : undefined
                          }
                          className={`h-7 px-2 text-[11px] font-bold rounded-lg ${
                            isSelf
                              ? "opacity-40 cursor-not-allowed text-slate-400 border-slate-200"
                              : "text-slate-700"
                          } gap-1`}
                        >
                          <RiEditLine className="size-3" /> Ubah
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isSelf || togglingUserId === String(u.id)}
                          onClick={() => handleToggleUserStatus(u)}
                          title={
                            isSelf
                              ? "Anda tidak dapat menonaktifkan akun sendiri"
                              : undefined
                          }
                          className={`h-7 px-2 text-[11px] font-bold rounded-lg ${
                            isSelf
                              ? "opacity-40 cursor-not-allowed text-slate-400 border-slate-200"
                              : isActive
                              ? "text-amber-700 hover:bg-amber-50 border-amber-200"
                              : "text-emerald-700 hover:bg-emerald-50 border-emerald-200"
                          }`}
                        >
                          {isActive ? "Nonaktifkan" : "Aktifkan"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isSelf}
                          onClick={() => setUserToDelete(u)}
                          title={
                            isSelf
                              ? "Anda tidak dapat menghapus akun sendiri"
                              : undefined
                          }
                          className={`h-7 px-2 text-[11px] font-bold rounded-lg ${
                            isSelf
                              ? "opacity-40 cursor-not-allowed text-slate-400 border-slate-200"
                              : "text-red-600 hover:bg-red-50 border-red-200"
                          } gap-1`}
                        >
                          <RiDeleteBinLine className="size-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* MODAL: Tambah Akun Pengguna Baru */}
      <Dialog open={createUserOpen} onOpenChange={setCreateUserOpen}>
        <DialogContent className="max-w-full sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Tambah Akun Pengguna Baru</DialogTitle>
            <DialogDescription>
              Buat akun pengguna baru dengan peran resmi di ekosistem LPG Pertamina.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateUser} className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">Nama Lengkap</Label>
              <Input
                required
                value={newUserForm.nama_lengkap}
                onChange={(e) =>
                  setNewUserForm({ ...newUserForm, nama_lengkap: e.target.value })
                }
                placeholder="Contoh: Budi Santoso"
                className="h-9 text-xs rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">Email Resmi</Label>
              <Input
                type="email"
                required
                value={newUserForm.email}
                onChange={(e) =>
                  setNewUserForm({ ...newUserForm, email: e.target.value })
                }
                placeholder="budi@gasdelivery.id"
                className="h-9 text-xs rounded-xl"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">No. WhatsApp</Label>
                <PhoneInput
                  defaultCountry="ID"
                  value={newUserForm.no_telepon}
                  onChange={(val) =>
                    setNewUserForm({ ...newUserForm, no_telepon: val })
                  }
                  placeholder="812 3456 7890"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">Peran (Role)</Label>
                <Select
                  value={newUserForm.role}
                  onValueChange={(v) =>
                    v &&
                    setNewUserForm({
                      ...newUserForm,
                      role: v as "Agent" | "Outlet" | "Konsumen" | "Pertamina",
                    })
                  }
                >
                  <SelectTrigger className="w-full h-9 text-xs rounded-xl bg-white">
                    <SelectValue>
                      {newUserForm.role === "Agent"
                        ? "Agent (Distributor)"
                        : newUserForm.role === "Outlet"
                        ? "Outlet (Pangkalan)"
                        : newUserForm.role === "Konsumen"
                        ? "Konsumen"
                        : "Pertamina HQ"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="z-[1100]">
                    <SelectItem value="Agent">Agent (Distributor)</SelectItem>
                    <SelectItem value="Outlet">Outlet (Pangkalan)</SelectItem>
                    <SelectItem value="Konsumen">Konsumen</SelectItem>
                    <SelectItem value="Pertamina">Pertamina HQ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">Kata Sandi Awal</Label>
              <Input
                type="password"
                value={newUserForm.password}
                onChange={(e) =>
                  setNewUserForm({ ...newUserForm, password: e.target.value })
                }
                placeholder="Minimal 6 karakter"
                className="h-9 text-xs rounded-xl"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateUserOpen(false)}
                className="text-xs rounded-xl"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submittingUser}
                className="bg-[#0037B8] hover:bg-[#002D9C] text-white text-xs font-bold rounded-xl"
              >
                {submittingUser ? "Menyimpan..." : "Simpan Akun"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: Ubah Akun Pengguna */}
      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent className="max-w-full sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Ubah Akun Pengguna</DialogTitle>
            <DialogDescription>
              Perbarui rincian identitas, peran hak akses, dan status keaktifan akun.
            </DialogDescription>
          </DialogHeader>
          {editingUser && (
            <form onSubmit={handleUpdateUser} className="space-y-3 py-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">Nama Lengkap</Label>
                <Input
                  required
                  value={editUserForm.nama_lengkap}
                  onChange={(e) =>
                    setEditUserForm({ ...editUserForm, nama_lengkap: e.target.value })
                  }
                  className="h-9 text-xs rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-slate-700">Email Autentikasi</Label>
                  <span className="text-[10px] text-muted-foreground font-medium">Terkunci (Auth)</span>
                </div>
                <Input
                  type="email"
                  disabled
                  value={editUserForm.email}
                  className="h-9 text-xs rounded-xl bg-slate-50 text-slate-500 cursor-not-allowed"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">No. WhatsApp</Label>
                  <PhoneInput
                    defaultCountry="ID"
                    value={editUserForm.no_telepon}
                    onChange={(val) =>
                      setEditUserForm({ ...editUserForm, no_telepon: val })
                    }
                    placeholder="812 3456 7890"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Peran (Role)</Label>
                  <Select
                    value={editUserForm.role}
                    onValueChange={(v) =>
                      v &&
                      setEditUserForm({
                        ...editUserForm,
                        role: v as "Agent" | "Outlet" | "Konsumen" | "Pertamina",
                      })
                    }
                  >
                    <SelectTrigger className="w-full h-9 text-xs rounded-xl bg-white">
                      <SelectValue>
                        {editUserForm.role === "Agent"
                          ? "Agent (Distributor)"
                          : editUserForm.role === "Outlet"
                          ? "Outlet (Pangkalan)"
                          : editUserForm.role === "Konsumen"
                          ? "Konsumen"
                          : "Pertamina HQ"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="z-[1100]">
                      <SelectItem value="Agent">Agent (Distributor)</SelectItem>
                      <SelectItem value="Outlet">Outlet (Pangkalan)</SelectItem>
                      <SelectItem value="Konsumen">Konsumen</SelectItem>
                      <SelectItem value="Pertamina">Pertamina HQ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1 pt-1">
                <Label className="text-xs font-bold text-slate-700">Status Akun</Label>
                <Select
                  value={editUserForm.is_active ? "active" : "inactive"}
                  onValueChange={(v) =>
                    setEditUserForm({ ...editUserForm, is_active: v === "active" })
                  }
                >
                  <SelectTrigger className="w-full h-9 text-xs rounded-xl bg-white">
                    <SelectValue>
                      {editUserForm.is_active ? "Aktif (Dapat Login)" : "Nonaktif (Dibekukan)"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="z-[1100]">
                    <SelectItem value="active">Aktif (Dapat Login)</SelectItem>
                    <SelectItem value="inactive">Nonaktif (Dibekukan)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingUser(null)}
                  className="text-xs rounded-xl"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submittingEditUser}
                  className="bg-[#0037B8] hover:bg-[#002D9C] text-white text-xs font-bold rounded-xl"
                >
                  {submittingEditUser ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ALERT DIALOG: Konfirmasi Hapus Akun */}
      <AlertDialog
        open={!!userToDelete}
        onOpenChange={(open) => !open && setUserToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <DialogTitle>Hapus Akun Pengguna?</DialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus akun{" "}
              <strong>{userToDelete?.nama_lengkap}</strong> ({userToDelete?.email})?
              Tindakan ini akan mencabut seluruh akses login dan hak operasional pengguna dari sistem.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={deletingUser}
              className="text-xs rounded-xl"
            >
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingUser}
              onClick={handleConfirmDeleteUser}
              className="bg-[#D92D20] hover:bg-red-700 text-white text-xs font-bold rounded-xl"
            >
              {deletingUser ? "Menghapus..." : "Ya, Hapus Akun"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
