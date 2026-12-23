import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';

interface ModulePlaceholderProps {
  title: string;
  phase: number;
  description: string;
}

export const ModulePlaceholderPage: React.FC<ModulePlaceholderProps> = ({
  title,
  phase,
  description,
}) => {
  const { profile } = useAuth();
  const timeline = profile?.pregnancy_profile?.timeline;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-soft-sage px-3 py-1 text-xs font-semibold text-deep-sage">
            <Sparkles className="h-3.5 w-3.5" />
            Scheduled for Phase {phase}
          </span>
          <h1 className="mt-2 font-serif text-2xl font-semibold text-deep-sage sm:text-3xl">
            {title}
          </h1>
        </div>
      </div>

      <Card padding="lg" className="space-y-4">
        <p className="text-sm leading-relaxed text-deep-sage/85">{description}</p>

        {timeline ? (
          <div className="rounded-xl bg-warm-cream/70 p-4 text-sm text-deep-sage">
            Your pregnancy profile is active: <strong>Week {timeline.current_week}</strong> (Trimester{' '}
            {timeline.trimester}), estimated due date{' '}
            <strong>{timeline.estimated_due_date}</strong>.
          </div>
        ) : (
          <div className="rounded-xl bg-warm-cream/70 p-4 text-sm text-deep-sage flex flex-wrap items-center justify-between gap-3">
            <span>Complete your pregnancy setup to personalize every module.</span>
            <Link to="/onboarding">
              <Button size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Complete Onboarding
              </Button>
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
};
