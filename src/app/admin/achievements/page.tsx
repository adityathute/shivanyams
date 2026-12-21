"use client";
import { StatisticsAccess } from "../statistics/StatisticsAccess";
import { AchievementsDashboard } from "../../../components/achievements/AchievementsDashboard";
import { AchievementLoadingSkeleton } from "../../../components/achievements/AchievementLoadingSkeleton";
export default function AdminAchievements() {
  return <StatisticsAccess loadingFallback={<AchievementLoadingSkeleton fullPage admin />}>{id => <AchievementsDashboard key={id} accountId={id} admin />}</StatisticsAccess>;
}
