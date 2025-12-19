export default function getScoreColor(score) {
if (score >= 80) return '#4CAF50';
if (score >= 60) return '#8BC34A';
if (score >= 40) return '#FFC107';
if (score >= 20) return '#FF9800';
return '#F44336';
}
