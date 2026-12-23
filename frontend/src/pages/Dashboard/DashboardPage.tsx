import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Baby,
  CalendarClock,
  FileText,
  Heart,
  Sparkles,
  Volume2,
  Activity,
  ArrowRight,
  Apple,
} from 'lucide-react';
import { dashboardApi } from '../../services/api';
import type { DashboardResponse } from '../../types/baby';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { AlertBanner } from '../../components/common/AlertBanner';
import { BabyIllustration3D } from '../../components/common/BabyIllustration3D';

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    dashboardApi
      .getDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Preparing your personalized dashboard..." />;
  if (error || !data) {
    return <AlertBanner type="error" message={error || 'Could not load dashboard data.'} />;
  }

  const { pregnancy_overview: preg, baby_overview: baby, daily_companion: companion, quick_info } = data;

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-deep-sage/65">
            MomBae Companion
          </p>
          <h1 className="font-serif text-2xl font-semibold text-deep-sage sm:text-3xl">
            Hello, {data.mother_name}
          </h1>
        </div>
        {!preg.onboarding_completed && (
          <Link to="/onboarding">
            <Button variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Complete Pregnancy Setup
            </Button>
          </Link>
        )}
      </div>

      {/* Pregnancy Overview Card */}
      <Card className="bg-gradient-to-br from-warm-cream/85 via-white to-soft-sage/60 border-warm-rose/30">
        <div className="grid gap-6 md:grid-cols-3 md:items-center">
          <div className="md:col-span-2 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-deep-sage shadow-sm">
              <Heart className="h-3.5 w-3.5 fill-warm-rose text-deep-sage" />
              <span>
                Week {preg.current_week} (+{preg.current_day_in_week}d) • Trimester {preg.trimester}
                {preg.baby_nickname ? ` • ${preg.baby_nickname}` : ''}
              </span>
            </div>
            <h2 className="font-serif text-xl font-semibold text-deep-sage sm:text-2xl">
              Your baby is about the size of a {baby.size_comparison.toLowerCase()}
            </h2>
            <p className="text-sm text-deep-sage/80">{baby.summary}</p>

            {/* Progress Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-xs font-medium text-deep-sage/75">
                <span>Pregnancy Progress</span>
                <span>{preg.progress_percent}% complete</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/80">
                <div
                  className="h-full rounded-full bg-deep-sage transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(4, preg.progress_percent))}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-white/85 p-4 border border-deep-sage/10">
            <div>
              <p className="text-xs text-deep-sage/65">Estimated Due Date</p>
              <p className="mt-0.5 text-sm font-semibold text-deep-sage">
                {preg.estimated_due_date || 'Not set'}
              </p>
            </div>
            <div>
              <p className="text-xs text-deep-sage/65">Days Remaining</p>
              <p className="mt-0.5 text-sm font-semibold text-deep-sage">
                {preg.days_remaining} days
              </p>
            </div>
            <div>
              <p className="text-xs text-deep-sage/65">Approx. Length</p>
              <p className="mt-0.5 text-sm font-semibold text-deep-sage">
                {baby.length_cm ? `${baby.length_cm} cm` : 'Early stage'}
              </p>
            </div>
            <div>
              <p className="text-xs text-deep-sage/65">Approx. Weight</p>
              <p className="mt-0.5 text-sm font-semibold text-deep-sage">
                {baby.weight_g ? `${baby.weight_g} g` : 'Early stage'}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Main Grid: Baby Overview + Daily Companion */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-deep-sage">
              Baby Development Preview
            </h2>
            <Link to="/my-baby" className="text-xs font-semibold text-deep-sage hover:underline">
              Explore Week 1–40 →
            </Link>
          </div>

          <BabyIllustration3D week={baby.week} sizeComparison={baby.size_comparison} />

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-deep-sage/70">
              Key Milestones This Week
            </p>
            <ul className="space-y-1.5">
              {baby.milestones.map((m) => (
                <li key={m} className="flex items-center gap-2 text-sm text-deep-sage/85">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-warm-rose" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <div className="space-y-6">
          {/* Daily Companion */}
          <Card padding="lg" className="bg-soft-sage/35 border-deep-sage/10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="h-5 w-5 text-deep-sage" />
                <h2 className="font-serif text-lg font-semibold text-deep-sage">
                  Daily Baby Voice Companion
                </h2>
              </div>
              <Link to="/baby-voice">
                <Button size="sm" variant="secondary">
                  Open Baby Voice
                </Button>
              </Link>
            </div>

            <blockquote className="rounded-2xl bg-white p-4 font-serif text-base italic text-deep-sage shadow-sm">
              “{companion.daily_baby_message}”
            </blockquote>

            <div className="rounded-xl bg-white/75 p-3.5 text-sm text-deep-sage/85">
              <span className="font-semibold text-deep-sage">Daily Care Tip: </span>
              {companion.daily_tip}
            </div>

            <p className="text-[11px] text-deep-sage/65">{companion.voice_disclaimer}</p>
          </Card>

          {/* Nutrition & Wellness Tip */}
          <Card padding="md" className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-deep-sage">
              <Apple className="h-4 w-4 text-deep-sage" />
              <span>General Nutrition Note</span>
            </div>
            <p className="text-sm text-deep-sage/80">{quick_info.nutrition_tip}</p>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <Card padding="lg" className="space-y-4">
        <h2 className="font-serif text-lg font-semibold text-deep-sage">Quick Actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Link to="/baby-movements" className="block">
            <div className="flex items-center gap-3 rounded-xl border border-deep-sage/10 bg-warm-cream/40 p-3.5 hover:bg-warm-cream/80 transition">
              <Activity className="h-5 w-5 text-deep-sage shrink-0" />
              <span className="text-sm font-medium text-deep-sage">Record Movement</span>
            </div>
          </Link>
          <Link to="/baby-voice" className="block">
            <div className="flex items-center gap-3 rounded-xl border border-deep-sage/10 bg-warm-rose/20 p-3.5 hover:bg-warm-rose/35 transition">
              <Volume2 className="h-5 w-5 text-deep-sage shrink-0" />
              <span className="text-sm font-medium text-deep-sage">Listen to Baby Voice</span>
            </div>
          </Link>
          <Link to="/my-reports" className="block">
            <div className="flex items-center gap-3 rounded-xl border border-deep-sage/10 bg-baby-blue/25 p-3.5 hover:bg-baby-blue/40 transition">
              <FileText className="h-5 w-5 text-deep-sage shrink-0" />
              <span className="text-sm font-medium text-deep-sage">Upload Report</span>
            </div>
          </Link>
          <Link to="/my-baby" className="block">
            <div className="flex items-center gap-3 rounded-xl border border-deep-sage/10 bg-soft-sage/50 p-3.5 hover:bg-soft-sage/80 transition">
              <Baby className="h-5 w-5 text-deep-sage shrink-0" />
              <span className="text-sm font-medium text-deep-sage">View Development</span>
            </div>
          </Link>
          <Link to="/appointments" className="block">
            <div className="flex items-center gap-3 rounded-xl border border-deep-sage/10 bg-white p-3.5 hover:bg-soft-sage/40 transition">
              <CalendarClock className="h-5 w-5 text-deep-sage shrink-0" />
              <span className="text-sm font-medium text-deep-sage">Add Appointment</span>
            </div>
          </Link>
        </div>
      </Card>
    </div>
  );
};
