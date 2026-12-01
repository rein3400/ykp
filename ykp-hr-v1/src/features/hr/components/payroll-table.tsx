"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/status-badge";
import { useToast } from "@/components/toast";

interface Payroll {
  payroll_id: string;
  payroll_period: string;
  employee_id: string;
  employee_name: string;
  basic_salary: string;
  net_salary: string;
  bonus_total?: string;
  incentive_total?: string;
  allowance_total?: string;
  penalty_total?: string;
  cash_advance_deduction?: string;
  other_deduction?: string;
  approval_status: string;
  payment_status: string;
  locked_status?: string;
  locked_at?: string;
  locked_by?: string;
  unlock_reason?: string;
  unlock_approved_by?: string;
  approved_by?: string;
  payment_reference?: string;
  needs_revision_reason?: string;
  needs_revision_by?: string;
  needs_revision_at?: string;
  finance_notified_at?: string;
  finance_notified_by?: string;
  email_sent_at?: string;
  email_sent_to?: string;
  email_sent_status?: string;
}

export function PayrollTable({
  data: initial,
  userRole
}: {
  data: Payroll[];
  userRole?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  // Keep client state in sync when server re-fetches after router.refresh().
  const [rows, setRows] = React.useState<Payroll[]>(initial);
  React.useEffect(() => {
    setRows(initial);
  }, [initial]);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [paymentRef, setPaymentRef] = React.useState("");
  const [paymentRefErr, setPaymentRefErr] = React.useState("");
  const [unlockId, setUnlockId] = React.useState<string | null>(null);
  const [unlockReason, setUnlockReason] = React.useState("");
  const [unlockErr, setUnlockErr] = React.useState("");
  const [editId, setEditId] = React.useState<string | null>(null);
  const [editDraft, setEditDraft] = React.useState<Record<string, string>>({});
  const [editErr, setEditErr] = React.useState("");

  const canUnlock = userRole === "owner" || userRole === "super_admin";
  const canEdit = ["owner", "super_admin", "finance_admin"].includes(userRole ?? "");

  async function validatePayment(id: string) {
    setBusyId(id);
    try {
      const r = await fetch("/api/hr/payroll/validate-payment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ payroll_id: id }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j?.error?.message ?? `HTTP ${r.status}`);
      const email = j?.data?.email;
      setRows((rs) =>
        rs.map((row) =>
          row.payroll_id === id
            ? {
                ...row,
                payment_status: "PAID",
                locked_status: "LOCKED",
                email_sent_status: email?.sent ? (email.mocked ? "MOCKED" : "SENT") : row.email_sent_status,
                email_sent_to: email?.to ?? row.email_sent_to,
              }
            : row
        )
      );
      if (email?.sent) toast.success(`Pembayaran divalidasi — slip gaji terkirim ke ${email.to} (${email.mocked ? "mock" : "SMTP"})`);
      else if (email?.error) toast.success(`Pembayaran divalidasi — slip belum terkirim: ${email.error}`);
      else toast.success("Pembayaran divalidasi");
      router.refresh();
    } catch (e) {
      toast.error("Gagal validasi pembayaran", e instanceof Error ? e.message : "Terjadi kesalahan");
    } finally {
      setBusyId(null);
    }
  }

  async function approve(id: string) {
    setBusyId(id);
    try {
      const r = await fetch("/api/hr/payroll/approve", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ payroll_id: id, decision: "APPROVE" }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j?.error?.message ?? `HTTP ${r.status}`);
      }
      const j = await r.json().catch(() => ({}));
      const email = j?.data?.email ?? j?.email;
      setRows((rs) =>
        rs.map((row) =>
          row.payroll_id === id
            ? {
                ...row,
                approval_status: "APPROVED",
                locked_status: "LOCKED",
                payment_status: "READY_TO_PAY",
                email_sent_status: email?.sent ? (email.mocked ? "MOCKED" : "SENT") : row.email_sent_status,
                email_sent_to: email?.to ?? row.email_sent_to,
              }
            : row
        )
      );
      if (email?.sent) {
        toast.success(`Payroll disetujui — email slip terkirim ke ${email.to} via ${email.from} (${email.mocked ? "mock" : "SMTP"})`);
      } else if (email?.error) {
        toast.success(`Payroll disetujui — email gagal: ${email.error}`);
      } else {
        toast.success("Payroll legacy disetujui — terkunci & masuk antrean Finance");
      }
      router.refresh();
    } catch (e) {
      toast.error("Gagal approve payroll", e instanceof Error ? e.message : "Terjadi kesalahan");
    } finally {
      setBusyId(null);
    }
  }

  function toggleMarkPaid(id: string) {
    setExpandedId(expandedId === id ? null : id);
    setPaymentRef("");
    setPaymentRefErr("");
  }

  async function markPaid(id: string) {
    if (!paymentRef.trim()) {
      setPaymentRefErr("Payment reference wajib diisi.");
      return;
    }
    setPaymentRefErr("");
    setBusyId(id);
    try {
      const r = await fetch("/api/hr/payroll/mark-paid", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ payroll_id: id, payment_reference: paymentRef }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j?.error?.message ?? `HTTP ${r.status}`);
      }
      const j = await r.json().catch(() => ({}));
      const locked = j?.data?.locked_status === "LOCKED";
      setRows((rs) =>
        rs.map((row) =>
          row.payroll_id === id
            ? {
                ...row,
                payment_status: "PAID",
                payment_reference: paymentRef,
                locked_status: locked ? "LOCKED" : row.locked_status,
                locked_at: j?.data?.locked_at ?? row.locked_at,
                locked_by: j?.data?.locked_by ?? row.locked_by
              }
            : row
        )
      );
      setExpandedId(null);
      setPaymentRef("");
      toast.success("Payroll ditandai dibayar");
      router.refresh();
    } catch (e) {
      toast.error("Gagal menandai dibayar", e instanceof Error ? e.message : "Terjadi kesalahan");
    } finally {
      setBusyId(null);
    }
  }

  function toggleEdit(row: Payroll) {
    setEditId(editId === row.payroll_id ? null : row.payroll_id);
    setEditErr("");
    setEditDraft({
      basic_salary: String(row.basic_salary ?? "0"),
      bonus_total: String(row.bonus_total ?? "0"),
      incentive_total: String(row.incentive_total ?? "0"),
      allowance_total: String(row.allowance_total ?? "0"),
      penalty_total: String(row.penalty_total ?? "0"),
      cash_advance_deduction: String(row.cash_advance_deduction ?? "0"),
      other_deduction: String(row.other_deduction ?? "0"),
    });
  }

  async function saveEdit(id: string) {
    setEditErr("");
    setBusyId(id);
    try {
      const r = await fetch("/api/hr/payroll/edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payroll_id: id, ...editDraft }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j?.error?.message ?? "Gagal menyimpan");
      setRows((prev) => prev.map((row) => (row.payroll_id === id ? { ...row, ...j.data } : row)));
      setEditId(null);
      toast.success("Payroll diperbarui");
      router.refresh();
    } catch (e) {
      setEditErr(e instanceof Error ? e.message : "Terjadi kesalahan");
    } finally {
      setBusyId(null);
    }
  }

  function toggleUnlock(id: string) {
    setUnlockId(unlockId === id ? null : id);
    setUnlockReason("");
    setUnlockErr("");
  }

  async function confirmUnlock(id: string) {
    if (!unlockReason.trim()) {
      setUnlockErr("Alasan unlock wajib diisi.");
      return;
    }
    setUnlockErr("");
    setBusyId(id);
    try {
      const r = await fetch("/api/hr/payroll/unlock", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ payroll_id: id, reason: unlockReason }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j?.error?.message ?? `HTTP ${r.status}`);
      }
      setRows((rs) =>
        rs.map((row) =>
          row.payroll_id === id
            ? {
                ...row,
                locked_status: "UNLOCKED",
                unlock_reason: unlockReason,
                unlock_approved_by: "me"
              }
            : row
        )
      );
      setUnlockId(null);
      setUnlockReason("");
      toast.success("Payroll berhasil di-unlock");
      router.refresh();
    } catch (e) {
      toast.error("Gagal unlock payroll", e instanceof Error ? e.message : "Terjadi kesalahan");
    } finally {
      setBusyId(null);
    }
  }

  if (rows.length === 0) {
    return <p className="text-sm text-slate-500">Belum ada data payroll.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="min-w-full divide-y divide-slate-200">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Karyawan</th>
            <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Gaji Pokok</th>
            <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Net</th>
            <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Approval</th>
            <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Bayar</th>
            <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Lock</th>
            <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {rows.map((row) => {
            const isPending = row.approval_status === "PENDING";
            const isApproved = row.approval_status === "APPROVED";
            const isUnpaid = row.payment_status !== "PAID";
            const isExpanded = expandedId === row.payroll_id;
            const isLocked = row.locked_status === "LOCKED";
            const isUnlockExpanded = unlockId === row.payroll_id;
            return (
              <React.Fragment key={row.payroll_id}>
                <tr className={`hover:bg-slate-50${isLocked ? " bg-amber-50/50" : ""}`}>
                  <td className="px-3 py-2 text-sm">{row.employee_name} <span className="text-slate-400 text-xs">({row.employee_id})</span></td>
                  <td className="px-3 py-2 text-sm">{row.basic_salary}</td>
                  <td className="px-3 py-2 text-sm font-semibold">{row.net_salary}</td>
                  <td className="px-3 py-2 text-sm">
                    <StatusBadge status={row.approval_status} />
                    {row.approval_status === "NEEDS_REVISION" && row.needs_revision_reason && (
                      <div className="mt-1 max-w-56 text-xs text-orange-700" title={row.needs_revision_by ? `Diminta oleh ${row.needs_revision_by}${row.needs_revision_at ? ` • ${row.needs_revision_at}` : ""}` : undefined}>
                        Revisi: {row.needs_revision_reason}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 text-sm">
                    <StatusBadge status={row.payment_status} />
                  </td>
                  <td className="px-3 py-2 text-sm">
                    {isLocked ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 border border-amber-200"
                        title={row.locked_at ? `Terkunci sejak ${row.locked_at} — Generate Payroll otomatis mengunci (auto-approve) atau approval legacy${row.locked_by ? ` oleh ${row.locked_by}` : ""}` : "Terkunci"}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                          <path fillRule="evenodd" d="M10 1a4 4 0 00-4 4v2H5a2 2 0 00-2 2v7a2 2 0 002 2h10a2 2 0 002-2V9a2 2 0 00-2-2h-1V5a4 4 0 00-4-4zm2 6V5a2 2 0 10-4 0v2h4z" clipRule="evenodd" />
                        </svg>
                        LOCKED
                      </span>
                    ) : row.locked_status === "UNLOCKED" ? (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500" title={row.unlock_reason ? `Unlocked: ${row.unlock_reason}` : undefined}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                          <path d="M10 1a4 4 0 00-4 4v2H5a2 2 0 00-2 2v7a2 2 0 002 2h10a2 2 0 002-2V9a2 2 0 00-2-2h-1V5a4 4 0 00-4-4zm-2 6V5a2 2 0 112 0v2H8z" />
                        </svg>
                        unlocked
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="flex justify-end gap-2">
                      {isPending && !isLocked && (
                        <button
                          type="button"
                          onClick={() => approve(row.payroll_id)}
                          disabled={busyId !== null}
                          className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {busyId === row.payroll_id ? "…" : "Setujui"}
                        </button>
                      )}
                      {isApproved && isUnpaid && (
                        <button
                          type="button"
                          onClick={() => validatePayment(row.payroll_id)}
                          disabled={busyId !== null}
                          className="rounded-md bg-[#E01020] px-3 py-1 text-xs font-medium text-white hover:bg-[#9c0b16] disabled:opacity-50"
                          title="Validasi terima bukti transfer + kirim slip gaji via email (bisa pada baris terkunci — stamp pembayaran, bukan edit angka)"
                        >
                          Validasi Pembayaran
                        </button>
                      )}
                      {isApproved && isUnpaid && (
                        <button
                          type="button"
                          onClick={() => toggleMarkPaid(row.payroll_id)}
                          disabled={busyId !== null}
                          className="rounded-md bg-[#E01020] px-3 py-1 text-xs font-medium text-white hover:bg-[#9c0b16] disabled:opacity-50"
                        >
                          Tandai Dibayar
                        </button>
                      )}
                      {canEdit && !isLocked && row.payment_status !== "PAID" && (
                        <button
                          type="button"
                          onClick={() => toggleEdit(row)}
                          disabled={busyId !== null}
                          className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          {editId === row.payroll_id ? "Tutup" : "Edit"}
                        </button>
                      )}
                      {isLocked && canUnlock && (
                        <button
                          type="button"
                          onClick={() => toggleUnlock(row.payroll_id)}
                          disabled={busyId !== null}
                          className="rounded-md border border-amber-400 px-3 py-1 text-xs font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-50"
                        >
                          Unlock
                        </button>
                      )}
                      {isLocked && !canUnlock && (
                        <span className="text-xs text-slate-400" title="Hanya owner/super_admin yang dapat unlock">locked</span>
                      )}
                    </div>
                  </td>
                </tr>
                {editId === row.payroll_id && canEdit && (
                  <tr className="bg-slate-50">
                    <td colSpan={7} className="px-3 py-3">
                      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
                        {[
                          ["basic_salary", "Gaji Pokok"],
                          ["bonus_total", "Bonus"],
                          ["incentive_total", "Insentif"],
                          ["allowance_total", "Tunjangan"],
                          ["penalty_total", "Penalti"],
                          ["cash_advance_deduction", "Kasbon"],
                          ["other_deduction", "Potongan Lain"],
                        ].map(([key, label]) => (
                          <label key={key} className="text-xs text-slate-600">
                            {label}
                            <input
                              inputMode="numeric"
                              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-sm"
                              value={editDraft[key] ?? ""}
                              onChange={(e) => setEditDraft({ ...editDraft, [key]: e.target.value })}
                            />
                          </label>
                        ))}
                      </div>
                      {editErr && <p className="mt-2 text-xs text-red-600">{editErr}</p>}
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => saveEdit(row.payroll_id)}
                          disabled={busyId !== null}
                          className="rounded-md bg-[#E01020] px-3 py-1 text-xs font-medium text-white hover:bg-[#9c0b16] disabled:opacity-50"
                        >
                          {busyId === row.payroll_id ? "Menyimpan…" : "Simpan Perubahan"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditId(null)}
                          className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Batal
                        </button>
                        <span className="self-center text-xs text-slate-500">Gross & net dihitung ulang otomatis.</span>
                      </div>
                    </td>
                  </tr>
                )}
                {isExpanded && (
                  <tr className="bg-blue-50">
                    <td colSpan={7} className="px-3 py-3">
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-blue-800">Payment reference (mis: TRF-2026-07-001)</label>
                        <input
                          value={paymentRef}
                          onChange={(e) => setPaymentRef(e.target.value)}
                          className="w-full rounded-md border border-blue-300 bg-white px-3 py-2 text-sm"
                          placeholder="TRF-2026-07-001"
                        />
                        {paymentRefErr && <div className="text-sm text-rose-600">{paymentRefErr}</div>}
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => markPaid(row.payroll_id)}
                            disabled={busyId !== null}
                            className="rounded-md bg-[#E01020] px-3 py-1 text-xs font-medium text-white hover:bg-[#9c0b16] disabled:opacity-50"
                          >
                            {busyId === row.payroll_id ? "…" : "Konfirmasi"}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleMarkPaid(row.payroll_id)}
                            disabled={busyId !== null}
                            className="rounded-md border border-slate-300 px-3 py-1 text-xs"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
                {isUnlockExpanded && (
                  <tr className="bg-amber-50">
                    <td colSpan={7} className="px-3 py-3">
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-amber-800">Alasan unlock payroll (wajib, tercatat di audit log)</label>
                        <textarea
                          value={unlockReason}
                          onChange={(e) => setUnlockReason(e.target.value)}
                          rows={2}
                          className="w-full rounded-md border border-amber-300 bg-white px-3 py-2 text-sm"
                          placeholder="Mis: koreksi salah perhitungan, data belum final"
                        />
                        {unlockErr && <div className="text-sm text-rose-600">{unlockErr}</div>}
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => confirmUnlock(row.payroll_id)}
                            disabled={busyId !== null}
                            className="rounded-md bg-amber-600 px-3 py-1 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                          >
                            {busyId === row.payroll_id ? "…" : "Konfirmasi Unlock"}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleUnlock(row.payroll_id)}
                            disabled={busyId !== null}
                            className="rounded-md border border-slate-300 px-3 py-1 text-xs"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}