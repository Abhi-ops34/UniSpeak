import {
  Heart,
  Coffee,
  GraduationCap,
  BookOpenCheck,
  Store,
  History,
  TrainFront,
  Scale,
  Stethoscope,
  Flame,
  Briefcase,
  Cpu,
  Film,
  Brain,
  Home,
  Building2,
  CloudRain,
  Utensils,
  BookOpen,
  PackageCheck,
  Users,
  Compass,
  Trees,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import type { LanguageId, TutorPersona } from '../types';

export function IndiaFlag({ className = 'w-6 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} rounded-[3px] shrink-0 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`}
      aria-label="India flag"
    >
      <rect width="24" height="5.33" fill="#FF9933" />
      <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
      <rect y="10.67" width="24" height="5.33" fill="#138808" />
      <circle cx="12" cy="8" r="1.8" fill="none" stroke="#000080" strokeWidth="0.6" />
      <circle cx="12" cy="8" r="0.35" fill="#000080" />
    </svg>
  );
}

export function FrenchFlag({ className = 'w-6 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} rounded-[3px] shrink-0 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`}
      aria-label="France flag"
    >
      <rect width="8" height="16" fill="#0055A4" />
      <rect x="8" width="8" height="16" fill="#FFFFFF" />
      <rect x="16" width="8" height="16" fill="#EF4135" />
    </svg>
  );
}

export function SpanishFlag({ className = 'w-6 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} rounded-[3px] shrink-0 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`}
      aria-label="Spain flag"
    >
      <rect width="24" height="4" fill="#AA151B" />
      <rect y="4" width="24" height="8" fill="#F1BF00" />
      <rect y="12" width="24" height="4" fill="#AA151B" />
    </svg>
  );
}

export function GermanFlag({ className = 'w-6 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} rounded-[3px] shrink-0 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`}
      aria-label="Germany flag"
    >
      <rect width="24" height="5.33" fill="#000000" />
      <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
      <rect y="10.67" width="24" height="5.33" fill="#FFCE00" />
    </svg>
  );
}

export function JapaneseFlag({ className = 'w-6 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} rounded-[3px] shrink-0 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`}
      aria-label="Japan flag"
    >
      <rect width="24" height="16" fill="#FFFFFF" />
      <circle cx="12" cy="8" r="4.5" fill="#BC002D" />
    </svg>
  );
}

export function ItalianFlag({ className = 'w-6 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} rounded-[3px] shrink-0 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`}
      aria-label="Italy flag"
    >
      <rect width="8" height="16" fill="#009246" />
      <rect x="8" width="8" height="16" fill="#FFFFFF" />
      <rect x="16" width="8" height="16" fill="#CE2B37" />
    </svg>
  );
}

export function RussianFlag({ className = 'w-6 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} rounded-[3px] shrink-0 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`}
      aria-label="Russia flag"
    >
      <rect width="24" height="5.33" fill="#FFFFFF" />
      <rect y="5.33" width="24" height="5.34" fill="#0039A6" />
      <rect y="10.67" width="24" height="5.33" fill="#D52B1E" />
    </svg>
  );
}

export function ChineseFlag({ className = 'w-6 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} rounded-[3px] shrink-0 shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`}
      aria-label="China flag"
    >
      <rect width="24" height="16" fill="#DE2910" />
      <polygon points="5,2.2 5.7,4.2 7.8,4.2 6.1,5.4 6.7,7.4 5,6.2 3.3,7.4 3.9,5.4 2.2,4.2 4.3,4.2" fill="#FFDE00" />
      <circle cx="9.6" cy="2.5" r="0.7" fill="#FFDE00" />
      <circle cx="11.1" cy="4.2" r="0.7" fill="#FFDE00" />
      <circle cx="11.1" cy="6.4" r="0.7" fill="#FFDE00" />
      <circle cx="9.6" cy="8" r="0.7" fill="#FFDE00" />
    </svg>
  );
}

export function LanguageFlag({
  language,
  className = 'w-6 h-4',
}: {
  language: LanguageId;
  className?: string;
}) {
  switch (language) {
    case 'french':
      return <FrenchFlag className={className} />;
    case 'spanish':
      return <SpanishFlag className={className} />;
    case 'russian':
      return <RussianFlag className={className} />;
    case 'chinese':
      return <ChineseFlag className={className} />;
    case 'german':
      return <GermanFlag className={className} />;
    case 'japanese':
      return <JapaneseFlag className={className} />;
    case 'italian':
      return <ItalianFlag className={className} />;
    default:
      return <IndiaFlag className={className} />;
  }
}

export function TopicIcon({ name, className = 'w-6 h-6' }: { name: string; className?: string }) {
  switch (name) {
    case 'Heart':
      return <Heart className={className} />;
    case 'Coffee':
      return <Coffee className={className} />;
    case 'GraduationCap':
      return <GraduationCap className={className} />;
    case 'BookOpenCheck':
      return <BookOpenCheck className={className} />;
    case 'Store':
      return <Store className={className} />;
    case 'History':
      return <History className={className} />;
    case 'TrainFront':
      return <TrainFront className={className} />;
    case 'Scale':
      return <Scale className={className} />;
    case 'Stethoscope':
      return <Stethoscope className={className} />;
    case 'Flame':
      return <Flame className={className} />;
    case 'Briefcase':
      return <Briefcase className={className} />;
    case 'Cpu':
      return <Cpu className={className} />;
    case 'Film':
      return <Film className={className} />;
    case 'Brain':
      return <Brain className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'Building2':
      return <Building2 className={className} />;
    case 'CloudRain':
      return <CloudRain className={className} />;
    case 'Utensils':
      return <Utensils className={className} />;
    case 'BookOpen':
      return <BookOpen className={className} />;
    case 'PackageCheck':
      return <PackageCheck className={className} />;
    case 'Users':
      return <Users className={className} />;
    case 'Compass':
      return <Compass className={className} />;
    case 'Trees':
      return <Trees className={className} />;
    case 'MessageCircle':
      return <MessageCircle className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

export function TutorAvatar({
  tutor,
  size = 'md',
}: {
  tutor: TutorPersona;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}) {
  const sizes = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-28 h-28 text-3xl',
  };

  if (tutor.avatarUrl) {
    return (
      <div
        className={`${sizes[size]} rounded-full overflow-hidden shrink-0 bg-neutral-200 ring-2 ring-white shadow-sm`}
      >
        <img
          src={tutor.avatarUrl}
          alt={tutor.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizes[size]} rounded-full shrink-0 flex items-center justify-center font-semibold text-white ring-2 ring-white shadow-sm`}
      style={{ backgroundColor: tutor.accentColor }}
      aria-label={tutor.name}
    >
      {tutor.initials}
    </div>
  );
}
