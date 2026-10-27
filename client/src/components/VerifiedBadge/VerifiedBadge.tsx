import React from "react";
import { BadgeCheck } from "lucide-react";

interface Props {
  size?: number;
  className?: string;
}

const VerifiedBadge: React.FC<Props> = ({ size = 16, className = "" }) => {
  return (
    <span
      title="Проверенный аккаунт"
      style={{ display: "inline-flex", alignItems: "center" }}
    >
      <BadgeCheck
        size={size}
        color="#1d9bf0"
        fill="#1d9bf0"
        stroke="#1c1c1e"
        className={className}
      />
    </span>
  );
};

export default VerifiedBadge;
