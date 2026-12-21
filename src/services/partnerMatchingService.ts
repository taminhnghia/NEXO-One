import { normalizeVietnamese } from '../utils/format';
import type { MatchingWeights, PartnerLeadRegistration, PartnerProfile, ServiceJob } from '../types/v11';

export const DEFAULT_MATCHING_WEIGHTS: MatchingWeights = {
  skill: 30,
  experience: 15,
  rating: 15,
  availability: 15,
  budget: 10,
  onTime: 10,
  locationLanguage: 5,
};

export interface PartnerMatchResult {
  partner: PartnerProfile;
  score: number;
  reasons: string[];
}

export function matchPartnersForJob(
  job: ServiceJob,
  partners: PartnerProfile[],
  weights: MatchingWeights = DEFAULT_MATCHING_WEIGHTS
): PartnerMatchResult[] {
  const reqSkills = job.requiredSkills.map(normalizeVietnamese);

  return partners
    .filter((p) => p.approvalStatus === 'approved' && p.partnerTypes.some((t) => ['PT06', 'PT07', 'PT08', 'PT10'].includes(t)))
    .map((p) => {
      const pSkills = p.skills.map(normalizeVietnamese);
      const matchedSkills = reqSkills.filter((rs) => pSkills.some((ps) => ps.includes(rs) || rs.includes(ps)));
      const skillRatio = reqSkills.length > 0 ? matchedSkills.length / reqSkills.length : 0.5;
      const expScore = Math.min(1, p.experienceYears / 8);
      const ratingScore = Math.min(1, p.rating / 5);
      const availScore = p.availability === 'available' ? 1 : p.availability === 'busy' ? 0.45 : 0;
      const budgetScore =
        p.projectRateFrom <= job.budgetMax
          ? 1
          : Math.max(0.2, job.budgetMax / Math.max(1, p.projectRateFrom));
      const onTimeScore = Math.min(1, p.onTimeRate / 100);
      const locScore = job.workMode === 'remote' || normalizeVietnamese(p.province).includes(normalizeVietnamese(job.location)) ? 1 : 0.5;

      const totalWeight =
        weights.skill + weights.experience + weights.rating + weights.availability + weights.budget + weights.onTime + weights.locationLanguage;
      const weighted =
        skillRatio * weights.skill +
        expScore * weights.experience +
        ratingScore * weights.rating +
        availScore * weights.availability +
        budgetScore * weights.budget +
        onTimeScore * weights.onTime +
        locScore * weights.locationLanguage;

      const score = totalWeight > 0 ? Math.round((weighted / totalWeight) * 100) : 0;
      const reasons: string[] = [];
      if (matchedSkills.length > 0) reasons.push(`Khớp ${matchedSkills.length}/${job.requiredSkills.length} kỹ năng yêu cầu`);
      if (p.availability === 'available') reasons.push('Đang sẵn sàng nhận dự án');
      if (p.rating >= 4.7) reasons.push(`Đánh giá cao (${p.rating}/5)`);
      if (p.onTimeRate >= 92) reasons.push(`Đúng hạn ${p.onTimeRate}%`);

      return { partner: p, score, reasons };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Duplicate check WITHOUT leaking the other partner's customer record details.
 */
export function checkLeadDuplicate(
  candidate: { email: string; phone: string; taxId?: string; companyName?: string; website?: string },
  existing: PartnerLeadRegistration[]
): { isDuplicate: boolean; matchType?: 'email' | 'phone' | 'tax_id' | 'company' | 'domain' } {
  const normEmail = candidate.email.trim().toLowerCase();
  const normPhone = candidate.phone.replace(/\D/g, '');
  const normTax = (candidate.taxId || '').replace(/\D/g, '');
  const normCo = normalizeVietnamese(candidate.companyName || '');
  const normDomain = (candidate.website || '').replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0].toLowerCase();

  for (const l of existing) {
    if (l.registrationStatus === 'rejected') continue;
    if (normEmail && l.email.trim().toLowerCase() === normEmail) return { isDuplicate: true, matchType: 'email' };
    if (normPhone.length >= 8 && l.phone.replace(/\D/g, '') === normPhone) return { isDuplicate: true, matchType: 'phone' };
    if (normTax.length >= 8 && (l.taxId || '').replace(/\D/g, '') === normTax) return { isDuplicate: true, matchType: 'tax_id' };
    if (normCo.length >= 5 && normalizeVietnamese(l.companyName) === normCo) return { isDuplicate: true, matchType: 'company' };
    if (normDomain && (l.website || '').replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0].toLowerCase() === normDomain) {
      return { isDuplicate: true, matchType: 'domain' };
    }
  }
  return { isDuplicate: false };
}
