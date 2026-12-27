import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/role.middleware';
import { filterByGym, sheetsService } from '../services/sheets.service';
import { todayKolkata } from '../utils/ids';

const router = Router();

router.get('/overview', authenticate, requireRole('OWNER', 'STAFF'), async (req, res, next) => {
  try {
    const gymId = req.user!.gym_id;
    const [rawMembers, rawAttendance, rawPayments, rawInvoices] = await Promise.all([
      sheetsService.getRows('Members'),
      sheetsService.getRows('Attendance'),
      sheetsService.getRows('Payments'),
      sheetsService.getRows('Invoices'),
    ]);
    const members = filterByGym(rawMembers, gymId);
    const attendance = filterByGym(rawAttendance, gymId);
    const payments = filterByGym(rawPayments, gymId);
    const invoices = filterByGym(rawInvoices, gymId);

    const today = todayKolkata();
    const monthPrefix = today.slice(0, 7);

    const activeMembers = members.filter((m) => m.member_status === 'ACTIVE').length;
    const expiredMembers = members.filter((m) => m.member_status === 'EXPIRED').length;
    const todayAttendance = attendance.filter(
      (a) => a.local_date === today && a.verification_status === 'VERIFIED'
    ).length;

    const monthlyRevenuePaise = payments
      .filter((p) => p.payment_status === 'CAPTURED' && p.received_at.startsWith(monthPrefix))
      .reduce((sum, p) => sum + parseInt(p.amount_paise || '0', 10), 0);

    const outstandingDuesPaise = invoices
      .filter((i) => i.invoice_status !== 'PAID' && i.invoice_status !== 'CANCELLED')
      .reduce((sum, i) => sum + parseInt(i.balance_paise || '0', 10), 0);

    const in7Days = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
    const expiringSoon = members.filter(
      (m) => m.member_status === 'ACTIVE' && m.membership_end >= today && m.membership_end <= in7Days
    ).length;

    res.json({
      total_members: members.length,
      active_members: activeMembers,
      expired_members: expiredMembers,
      today_attendance: todayAttendance,
      monthly_revenue_paise: monthlyRevenuePaise,
      outstanding_dues_paise: outstandingDuesPaise,
      expiring_soon: expiringSoon,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/monthly', authenticate, requireRole('OWNER', 'STAFF'), async (req, res, next) => {
  try {
    const month = String(req.query.month || todayKolkata().slice(0, 7));
    const [rawInvoices, rawMembers] = await Promise.all([
      sheetsService.getRows('Invoices'),
      sheetsService.getRows('Members'),
    ]);
    const invoices = filterByGym(rawInvoices, req.user!.gym_id);
    const members = filterByGym(rawMembers, req.user!.gym_id);

    const monthInvoices = invoices.filter((i) => i.billing_period === month);
    const rows = monthInvoices.map((inv) => {
      const m = members.find((mem) => mem.member_id === inv.member_id);
      return {
        invoice_id: inv.invoice_id,
        member_id: inv.member_id,
        member_name: m?.full_name || inv.member_id,
        billing_period: inv.billing_period,
        due_paise: parseInt(inv.final_amount_paise || '0', 10),
        paid_paise: parseInt(inv.amount_paid_paise || '0', 10),
        balance_paise: parseInt(inv.balance_paise || '0', 10),
        status: inv.invoice_status,
      };
    });

    res.json({ month, rows });
  } catch (err) {
    next(err);
  }
});

export default router;
