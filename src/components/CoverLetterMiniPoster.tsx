import React from 'react';
import { ACCENT_TOKENS } from '../data/presets';
import { resolveCoverLetterTemplateId } from '../data/coverLetterTemplates';
import { BuiltInTemplateId, CoverLetterTemplateId, CVAccentId } from '../types/cv';

interface CoverLetterMiniPosterProps {
  id: CoverLetterTemplateId | BuiltInTemplateId;
  accentId: CVAccentId;
  size?: 'sm' | 'md';
}

export const CoverLetterMiniPoster: React.FC<CoverLetterMiniPosterProps> = ({
  id,
  accentId,
  size = 'sm',
}) => {
  const tpl = resolveCoverLetterTemplateId(id);
  const accent = ACCENT_TOKENS[accentId] || ACCENT_TOKENS.cobalt;
  const dims = size === 'md' ? 'w-[86px] h-[118px]' : 'w-[82px] h-[112px]';

  const bodyLines = (
    <div className="space-y-1">
      <div className="h-0.5 bg-zinc-200 rounded-full" />
      <div className="h-0.5 bg-zinc-200 rounded-full w-11/12" />
      <div className="h-0.5 bg-zinc-200 rounded-full w-4/5" />
      <div className="h-0.5 bg-zinc-200 rounded-full mt-1.5" />
      <div className="h-0.5 bg-zinc-200 rounded-full w-5/6" />
      <div className="h-0.5 bg-zinc-200 rounded-full w-2/3" />
    </div>
  );

  // Sidebar variants
  if (
    tpl === 'cl_meridian' ||
    tpl === 'cl_monolith' ||
    tpl === 'cl_arch' ||
    tpl === 'cl_metro' ||
    tpl === 'cl_swiss_grid'
  ) {
    const isDark = tpl === 'cl_monolith' || tpl === 'cl_metro';
    const railClass =
      tpl === 'cl_monolith'
        ? 'bg-[#102347]'
        : tpl === 'cl_metro'
        ? accent.solidBgClass
        : tpl === 'cl_swiss_grid'
        ? 'bg-slate-50 border-r border-zinc-200'
        : `${accent.tintBgClass} border-r border-zinc-200/70`;

    return (
      <div className={`${dims} bg-white border border-zinc-200 rounded-xs overflow-hidden grid grid-cols-[26px_1fr] shadow-2xs`}>
        <div className={`${railClass} flex flex-col justify-between overflow-hidden`}>
          <div>
            {tpl === 'cl_arch' && (
              <div className={`${accent.solidBgClass} h-3.5 rounded-b-[50%] -mx-1 mb-1.5`} />
            )}
            <div className="p-1.5 space-y-1.5">
              {tpl !== 'cl_swiss_grid' ? (
                <div className={`w-3.5 h-3.5 rounded-full mx-auto ${isDark ? 'bg-white/30' : 'bg-zinc-300'}`} />
              ) : (
                <div className={`w-3 h-0.5 ${accent.solidBgClass}`} />
              )}
              <div className={`h-1 rounded-xs ${isDark ? 'bg-white/85' : accent.solidBgClass} w-4/5`} />
              <div className={`h-0.5 rounded-full ${isDark ? 'bg-white/40' : 'bg-zinc-300'}`} />
              <div className={`h-0.5 rounded-full ${isDark ? 'bg-white/30' : 'bg-zinc-300'} w-3/4`} />
            </div>
          </div>
          {tpl === 'cl_arch' && (
            <div className={`${accent.solidBgClass} h-2 rounded-t-[50%] -mx-1`} />
          )}
        </div>
        <div className="p-2 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex justify-between">
              <div className="space-y-0.5 w-6">
                <div className="h-0.5 bg-zinc-400 rounded-full" />
                <div className="h-0.5 bg-zinc-200 rounded-full w-4/5" />
              </div>
              <div className="h-0.5 w-4 bg-zinc-300 rounded-full" />
            </div>
            <div className={`h-1 w-8 rounded-xs ${accent.solidBgClass} opacity-75`} />
            {bodyLines}
          </div>
          <div className="h-0.5 w-6 bg-zinc-500 rounded-full" />
        </div>
      </div>
    );
  }

  // Banner variants
  if (tpl === 'cl_vanguard' || tpl === 'cl_executive_slate' || tpl === 'cl_aurora') {
    const isDark = tpl === 'cl_vanguard' || tpl === 'cl_executive_slate';
    const bannerClass =
      tpl === 'cl_executive_slate'
        ? 'bg-[#0F244D]'
        : tpl === 'cl_vanguard'
        ? accent.solidBgClass
        : `${accent.softBannerBgClass} border-b ${accent.borderClass}`;

    return (
      <div className={`${dims} bg-white border border-zinc-200 rounded-xs overflow-hidden flex flex-col shadow-2xs`}>
        <div className={`${bannerClass} px-2 py-2.5 space-y-1`}>
          <div className={`h-1.5 w-10 rounded-xs ${isDark ? 'bg-white/95' : accent.solidBgClass}`} />
          <div className={`h-0.5 w-7 rounded-full ${isDark ? 'bg-white/50' : 'bg-zinc-400'}`} />
        </div>
        {tpl === 'cl_executive_slate' && <div className={`h-0.5 ${accent.solidBgClass}`} />}
        <div className="p-2 flex-1 flex flex-col justify-between">
          <div className="space-y-1.5">
            {tpl === 'cl_vanguard' ? (
              <div className={`h-2 ${accent.tintBgClass} border-l-2 ${accent.borderClass}`} />
            ) : (
              <div className={`h-0.5 w-8 ${accent.solidBgClass} rounded-full`} />
            )}
            {bodyLines}
          </div>
          <div className="h-0.5 w-6 bg-zinc-500 rounded-full" />
        </div>
      </div>
    );
  }

  if (tpl === 'cl_horizon') {
    return (
      <div className={`${dims} bg-white border border-zinc-200 rounded-xs overflow-hidden flex flex-col shadow-2xs`}>
        <div className="grid grid-cols-[1.3fr_1fr] h-6">
          <div className={`${accent.solidBgClass} p-1.5 flex items-center`}>
            <div className="h-1 w-8 bg-white/90 rounded-xs" />
          </div>
          <div className={`${accent.tintBgClass} p-1.5 space-y-0.5 flex flex-col justify-center`}>
            <div className="h-0.5 bg-zinc-400 rounded-full" />
            <div className="h-0.5 bg-zinc-300 rounded-full w-3/4" />
          </div>
        </div>
        <div className="p-2 flex-1 flex flex-col justify-between">
          <div className="space-y-1.5">
            <div className={`h-1 w-7 rounded-xs ${accent.solidBgClass} opacity-75`} />
            {bodyLines}
          </div>
          <div className="h-0.5 w-6 bg-zinc-500 rounded-full" />
        </div>
      </div>
    );
  }

  if (tpl === 'cl_cobalt_frame') {
    return (
      <div className={`${dims} bg-white border border-zinc-200 rounded-xs overflow-hidden flex shadow-2xs`}>
        <div className={`w-1.5 ${accent.solidBgClass} shrink-0`} />
        <div className="p-2 flex-1 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex justify-between items-center pb-1 border-b border-zinc-200">
              <div className={`h-1.5 w-8 rounded-xs ${accent.solidBgClass}`} />
              <div className="h-0.5 w-4 bg-zinc-300 rounded-full" />
            </div>
            <div className={`h-1.5 ${accent.tintBgClass} border-l-2 ${accent.borderClass}`} />
            {bodyLines}
          </div>
          <div className="h-0.5 w-6 bg-zinc-500 rounded-full" />
        </div>
      </div>
    );
  }

  if (tpl === 'cl_oxford') {
    return (
      <div className={`${dims} bg-white border border-zinc-200 rounded-xs p-1.5 flex shadow-2xs`}>
        <div className={`flex-1 border ${accent.borderClass} p-1.5 flex flex-col justify-between`}>
          <div className="space-y-1.5">
            <div className="flex flex-col items-center gap-0.5 pb-1 border-b border-zinc-200">
              <div className={`w-2.5 h-2.5 border ${accent.borderClass} ${accent.tintBgClass}`} />
              <div className="h-1 w-9 bg-zinc-800 rounded-xs" />
            </div>
            {bodyLines}
          </div>
          <div className="h-0.5 w-5 bg-zinc-500 rounded-full" />
        </div>
      </div>
    );
  }

  if (tpl === 'cl_diplomat' || tpl === 'cl_prestige') {
    return (
      <div className={`${dims} bg-white border border-zinc-200 rounded-xs p-2 flex flex-col justify-between shadow-2xs`}>
        <div className="space-y-2">
          <div className="flex flex-col items-center gap-1 pb-1.5 border-b border-zinc-200">
            <div className="h-1.5 w-11 bg-zinc-800 rounded-xs" />
            <div className={`h-0.5 w-6 rounded-full ${accent.solidBgClass}`} />
          </div>
          {bodyLines}
        </div>
        {tpl === 'cl_prestige' ? (
          <div className="pt-1 border-t border-zinc-200 flex justify-center">
            <div className="h-0.5 w-10 bg-zinc-300 rounded-full" />
          </div>
        ) : (
          <div className="h-0.5 w-6 bg-zinc-500 rounded-full" />
        )}
      </div>
    );
  }

  if (tpl === 'cl_atelier' || tpl === 'cl_chronicle') {
    return (
      <div className={`${dims} bg-white border border-zinc-200 rounded-xs p-2 flex flex-col justify-between shadow-2xs`}>
        <div className="space-y-2">
          <div
            className={`pb-1.5 ${
              tpl === 'cl_chronicle'
                ? 'border-t-2 border-b border-zinc-900 pt-1'
                : 'border-b border-zinc-900 flex items-end justify-between'
            }`}
          >
            <div className="h-2 w-9 bg-zinc-900 rounded-xs" />
            {tpl === 'cl_atelier' && (
              <div className={`h-2.5 w-4 border-l ${accent.borderClass} pl-0.5 space-y-0.5`}>
                <div className="h-0.5 bg-zinc-400 rounded-full" />
                <div className="h-0.5 bg-zinc-300 rounded-full" />
              </div>
            )}
          </div>
          {bodyLines}
        </div>
        <div className="h-0.5 w-6 bg-zinc-500 rounded-full" />
      </div>
    );
  }

  if (tpl === 'cl_veritas') {
    return (
      <div className={`${dims} bg-white border border-zinc-200 rounded-xs p-2 flex flex-col justify-between shadow-2xs`}>
        <div className="space-y-2">
          <div className="flex flex-col items-end space-y-0.5">
            <div className="h-1.5 w-8 bg-zinc-900 rounded-xs" />
            <div className="h-0.5 w-6 bg-zinc-300 rounded-full" />
          </div>
          <div className="h-0.5 w-9 bg-zinc-800 rounded-full" />
          {bodyLines}
        </div>
        <div className="h-0.5 w-6 bg-zinc-500 rounded-full" />
      </div>
    );
  }

  if (tpl === 'cl_studio_badge') {
    return (
      <div className={`${dims} bg-white border border-zinc-200 rounded-xs p-2 flex flex-col justify-between shadow-2xs`}>
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 pb-1.5 border-b border-zinc-200">
            <div className={`w-4 h-4 rounded-xs ${accent.solidBgClass} shrink-0`} />
            <div className="space-y-0.5 flex-1">
              <div className="h-1.5 w-8 bg-zinc-900 rounded-xs" />
              <div className="h-0.5 w-6 bg-zinc-300 rounded-full" />
            </div>
          </div>
          {bodyLines}
        </div>
        <div className="h-0.5 w-6 bg-zinc-500 rounded-full" />
      </div>
    );
  }

  if (tpl === 'cl_summit') {
    return (
      <div className={`${dims} bg-white border border-zinc-200 rounded-xs p-2 flex flex-col justify-between shadow-2xs`}>
        <div className="space-y-1.5">
          <div className="h-1.5 w-9 bg-zinc-900 rounded-xs" />
          <div className={`p-1 rounded-xs ${accent.tintBgClass} border ${accent.borderClass} space-y-0.5`}>
            <div className="h-0.5 w-6 bg-zinc-500 rounded-full" />
            <div className="h-0.5 w-8 bg-zinc-300 rounded-full" />
          </div>
          {bodyLines}
        </div>
        <div className="h-0.5 w-6 bg-zinc-500 rounded-full" />
      </div>
    );
  }

  if (tpl === 'cl_minimal_line') {
    return (
      <div className={`${dims} bg-white border border-zinc-200 rounded-xs p-2 flex flex-col justify-between shadow-2xs`}>
        <div className="space-y-2">
          <div className="pb-1.5 border-b border-zinc-200 space-y-1">
            <div className="h-1 w-10 bg-zinc-900 rounded-xs" />
            <div className="h-0.5 w-12 bg-zinc-300 rounded-full" />
          </div>
          {bodyLines}
        </div>
        <div className="h-0.5 w-5 bg-zinc-400 rounded-full" />
      </div>
    );
  }

  // cl_sovereign (default)
  return (
    <div className={`${dims} bg-white border border-zinc-200 rounded-xs overflow-hidden flex flex-col shadow-2xs`}>
      <div className={`h-1.5 w-full ${accent.solidBgClass}`} />
      <div className="p-2 flex-1 flex flex-col justify-between">
        <div className="space-y-2">
          <div className="pb-1.5 border-b border-zinc-200 space-y-1">
            <div className={`h-1.5 w-9 rounded-xs ${accent.solidBgClass}`} />
            <div className="h-0.5 w-7 bg-zinc-300 rounded-full" />
          </div>
          {bodyLines}
        </div>
        <div className="h-0.5 w-6 bg-zinc-500 rounded-full" />
      </div>
    </div>
  );
};
