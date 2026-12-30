import { formatPersianDate } from '@/forms/persianDate';
import { messages } from '@/messages';
import type { LoanFile } from '@/services/modules/approval';
import { detail, type Details, type InquiryKind } from '@/services/modules/loanInquiry';

const { inquiry: m, registration: r, approval: a, lending: l } = messages;
type Entry = [string, unknown];
const date = (v: unknown) => (typeof v === 'string' ? formatPersianDate(v) : '');
const money = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('fa-IR', { maximumFractionDigits: 10 }) : v);
const list = (v: unknown) => (Array.isArray(v) ? v.map(detail) : []);

export function inquirySections(kind: InquiryKind, file: LoanFile, data: Details) {
  const sections: { id: string; title: string; rows: { label: string; value: string }[][] }[] = [];
  function group(id: string, title: string, ...groups: Entry[][]) {
    const rows = groups
      .map((entries) =>
        entries.flatMap(([label, v]) => {
          const value =
            typeof v === 'boolean' ? (v ? m.yes : m.no) : typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
          return value ? [{ label, value }] : [];
        })
      )
      .filter((row) => row.length);
    if (rows.length) sections.push({ id, title, rows });
  }
  const d = data;
  const loan = kind === 'loan';
  group('identity', m.loan, [
    [a.file, file.loanFileNumber],
    [a.branch, d.branchCode ?? file.branchCode],
    [a.customerName, loan ? (d.customerTitle ?? file.customerTitle) : (d.customerSpec ?? file.customerTitle)],
    [a.customerNumber, d.customerCodes ?? file.customerCodes],
    [l.contract, d.contractTitle ?? file.contractTitle],
    [l.facility, d.facilityTitle ?? file.facilityTitle],
    [l.currency, d.currencyCode ?? file.currencyCode],
    [m.fileStatus, d.fileStatus ?? d.loanFileStatus ?? file.fileStatus],
    [m.lifeStatus, d.lifeStatus],
    [m.version, d.loanFileVersion ?? d.generalFileVersion],
    [m.contractCode, d.contractCode],
    [m.facilityCode, d.facilityCode],
    [m.memo, d.loanMemoNumber],
    [m.plan, detail(d.planTypeDTO).title]
  ]);
  if (loan) {
    group('finance', m.finance, [
      [a.accountCode, d.accountExternalRef],
      [r.approvalDate, date(d.approvalDate)],
      [m.approved, money(d.approvalAmount)],
      [m.loanAwardDate, date(d.loanAwardDate)],
      [m.loanAmount, money(d.loanAmount)],
      [r.interestRate, d.interestRate],
      [m.principal, money(d.principalDebitRemain)],
      [m.interest, money(d.interestDebitRemain)],
      [m.penalty, money(d.obligationPenaltyDebitRemain)]
    ]);
    group('terms', m.installments, [
      [m.installment, d.isInstallment],
      [m.installmentNumber, d.installmentNumber],
      [m.frequency, d.frequency],
      [m.firstInstallmentDate, date(d.firstInstallmentDate)],
      [r.year, d.loanDurationYear],
      [r.month, d.loanDurationMonth],
      [r.duration, d.loanDurationDay],
      [m.grace, d.sitFlag],
      [m.graceMonths, d.sitDurationMonth]
    ]);
    group('features', m.loanFlags, [
      [m.moratorium, d.moratoriumFlag],
      [m.funds, d.fundsFlag],
      [m.leasing, d.leasingFlag],
      [m.preferential, d.preferentialRateFlag],
      [m.debt, d.hasDebitFlag]
    ]);
    group(
      'pledges',
      m.pledges,
      ...list(d.loanCollateralDTOList).map((v): Entry[] => [
        [m.pledgeId, v.collateralId],
        [m.pledgeCode, detail(v.collateralDTO).collateralCode],
        [m.pledgeTitle, detail(v.collateralDTO).collateralTypeDesc],
        [m.assigned, money(v.assignedValue)],
        [m.assignedOn, date(v.assignDate)],
        [m.status, v.statusTitle ?? v.statusCode]
      ])
    );
    group(
      'deposits',
      m.deposit,
      ...list(d.depositCollateralList).map((v): Entry[] => [
        [m.pledgeCode, v.collateralCode],
        [a.accountCode, v.accountExternalRef],
        [m.assigned, money(v.assignedValue)],
        [l.currency, v.currencyCode]
      ])
    );
    return sections;
  }
  const q = detail(d.requestInfoDTO),
    b = detail(d.approvalDTO),
    s = detail(b.sap),
    p = detail(d.payeshInfoDTO);
  const t = detail(d.loanStepsAndOptionDTO),
    i = detail(d.installmentLoanStepsDTO),
    f = detail(d.form281DTO);
  group('request', r.request, [
    [r.requestNumber, d.requestNumber],
    [r.requestId, q.requestId],
    [r.requestDate, date(q.requestDate)],
    [m.requested, money(q.requestAmount)],
    [m.contractCode, q.contractCode],
    [m.facilityId, q.facilityID],
    [m.contractNo, q.contractNumber],
    [m.contractDate, date(q.contractDate)],
    [l.currency, q.currencyCode],
    [r.numberOfDaysInYear, q.numberOfDaysInYear],
    [r.effective, q.isCreatedInEffectedDate],
    [r.loanCreationEffectedDate, date(q.loanCreationEffectedDate)],
    [m.participants, q.isCoLoan],
    [r.description, q.description]
  ]);
  group('decision', r.decision, [
    [r.approvalNumber, b.approvalNumber],
    [r.approvalDate, date(b.approvalDate)],
    [r.approvalTypeId, b.approvalTypeId],
    [r.decisionRefId, b.decisionRefId],
    [r.committeeResultTypeId, b.committeeResultTypeId],
    [r.validityGracePeriod, b.validityGracePeriod],
    [r.expirationDate, date(b.expirationDate)],
    [r.approvalDesc, b.approvalDesc]
  ]);
  group(
    'credit',
    m.credit,
    [
      [m.iranScore, s.iranCreditRatingScore],
      [m.iranRating, s.iranCreditRatingRating],
      [m.score, s.sapScore],
      [m.grade, s.sapRating],
      [m.independent, s.independentInstitutionsRating],
      [m.payesh, p.isPayeshEnabled],
      [m.payeshCode, p.payeshRequestCode],
      [m.from, date(p.startDate)],
      [m.to, date(p.endDate)],
      [m.payeshAccount, p.accountID]
    ],
    ...list(p.payeshAccountsList)
      .filter((x) => x.accountID !== p.accountID)
      .map((x): Entry[] => [[m.payeshAccount, x.accountID]])
  );
  group('terms', r.terms, [
    [m.subjectId, t.subjectId],
    [m.approved, money(t.approvalAmount)],
    [a.accountCode, t.accountId],
    [r.interestRate, t.interestRate],
    [m.interestCode, t.interestModelInContractCode],
    [r.year, t.year],
    [r.month, t.month],
    [r.day, t.day],
    [r.duration, t.loanDurationDay],
    [r.due, date(i.contractDueDate)],
    [m.advance, i.advancedPaymentFlag],
    [m.grace, i.sitDurationFlag],
    [m.automatic, t.automaticRepaymentFlag],
    [m.early, t.earlyPaymentFlag],
    [m.preferential, t.preferentialRateFlag]
  ]);
  group(
    'partnership',
    m.partnership,
    ...[d.commercialLoanStepsDTO, d.nonCommercialLoanStepsDTO].map(detail).map((v): Entry[] => [
      [r.due, date(v.contractDueDate)],
      [m.bankCash, money(v.totalBankShareCashAmount)],
      [m.bankNonCash, money(v.totalBankShareNonCashAmount)],
      [m.customerCash, money(v.totalCustomerShareCashAmount)],
      [m.customerNonCash, money(v.totalCustomerShareNonCashAmount)]
    ])
  );
  group(
    'goods',
    r.goods,
    ...[...list(d.goodsDTOList), detail(d.goodsDTO)].map((g): Entry[] => [
      [r.item, g.goodsType],
      [r.unit, g.unit],
      [r.count, g.count],
      [m.unitPrice, money(g.goodsPrice)],
      [m.total, money(g.totalPrice)],
      [r.goodsDesc, g.description]
    ])
  );
  group(
    'deliveries',
    m.deliveries,
    ...list(d.deliveryGoodsDTOList).map((v): Entry[] => [
      [r.item, v.goodsType],
      [r.count, v.count],
      [m.deliveryDate, date(v.deliveryDate)],
      [m.total, money(v.totalPrice)]
    ])
  );
  const mor = detail(d.approvalMoratoriumDTO);
  group('moratorium', m.moratorium, [
    [m.previous, mor.prvLoanFileNumber],
    [m.approved, money(mor.approvalAmount)],
    [m.paymentByCustomer, money(mor.paymentByCustomerAmount)],
    [m.paymentByBank, money(mor.paymentByBankAccAmount)]
  ]);
  group('form281', m.report, [
    [m.memo, f.loanMemoNumber],
    [r.sectionTypeId, f.sectionTypeId],
    [r.sectionTypeDesc, f.sectionTypeDesc],
    [r.goalId, f.goalId],
    [r.goalDesc, f.goalDesc],
    [r.cityCode, f.cityCode],
    [r.subActivityId, f.subActivityId],
    [r.ghTypeId, f.ghTypeId],
    [r.usingTypeId, f.usingTypeId],
    [m.domestic, money(f.useInCountryAmount)],
    [m.exported, money(f.exportAmount)],
    [m.imported, money(f.importAmount)]
  ]);
  group(
    'common',
    m.common,
    ...list(d.commonCustomerDTOList).map((v): Entry[] => [
      [a.customerName, v.fullName],
      [a.customerNumber, v.externalRef],
      [m.share, v.portionRate],
      [m.details, v.relationTypeTitle]
    ])
  );
  group('accounts', m.otherAccounts, ...list(d.thirdCustomerAccountDTO).map((v): Entry[] => [[a.accountCode, v.accountId]]));
  group(
    'payments',
    m.paymentPlan,
    ...list(d.paymentPredictionDTOList).map((v): Entry[] => [
      [m.turn, v.turn],
      [m.amount, money(v.amount)],
      [m.details, v.description]
    ])
  );
  group(
    'collateral',
    m.collateralPlan,
    ...list(d.collateralPredictionDTOList).map((v): Entry[] => [
      [m.pledgeType, v.collateralTypeId],
      [m.amount, money(v.collateralAmount)],
      [m.details, v.description]
    ])
  );
  return sections;
}
export function ledgerRows(data?: Details) {
  return list(data?.ledgerList).map((v) => [v.alias, v.description, v.debitCredit, money(v.amountSum)]);
}
