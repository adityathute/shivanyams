"use client";
import { StatisticsAccess } from "../statistics/StatisticsAccess";
import { AchievementsDashboard } from "../../../components/achievements/AchievementsDashboard";
export default function AdminAchievements() {
  return <StatisticsAccess>{id => <AchievementsDashboard key={id} accountId={id} admin />}</StatisticsAccess>;
}
