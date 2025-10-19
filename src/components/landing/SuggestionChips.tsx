"use client";

import { Button } from "@/components/ui/button";
import { SEARCH_SUGGESTIONS } from "@/lib/landing/suggestions";
import { cn } from "@/lib/utils";

interface SuggestionChipsProps {
  onSuggestionClick: (suggestion: string) => void;
}

export function SuggestionChips({ onSuggestionClick }: SuggestionChipsProps) {
  return (
    <div className="flex items-center justify-center flex-wrap gap-2 mt-6 max-w-4xl mx-auto">
      {SEARCH_SUGGESTIONS.map((suggestion) => (
        <Button
          key={suggestion}
          variant="outline"
          onClick={() => onSuggestionClick(suggestion)}
          className={cn(
            "rounded-full text-sm",
            "border-border bg-background/50 backdrop-blur-sm",
            "hover:bg-accent hover:text-accent-foreground",
            "transition-all duration-200 hover:scale-105"
          )}
        >
          {suggestion}
        </Button>
      ))}
    </div>
  );
}
