"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCompetitors } from "@/hooks/useCompetitors";
import { logFormInteraction } from "@/lib/dashboard/utils";
import { logger } from "@/lib/logger";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MultiSelect, MultiSelectOption } from "@/components/ui/multi-select";
import { Save } from "lucide-react";
import { COUNTRIES, LANGUAGES, INDUSTRIES, NICHES } from "@/lib/dashboard/constants";
import {
  normalizeDomain,
  validateDomain,
  validateGoogleAdvertiserId,
} from "@/lib/dashboard/utils";
import type { Competitor } from "@/lib/dashboard/types";

// Form validation schema
const competitorFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name is too long"),
  website: z
    .string()
    .min(1, "Website is required")
    .refine((val) => validateDomain(val), {
      message: "Please enter a valid domain (e.g., example.com)",
    }),
  googleAdvertiserId: z
    .string()
    .min(1, "Google Advertiser ID is required")
    .refine((val) => validateGoogleAdvertiserId(val), {
      message: 'Must be in format "AR-XXXXXXXXXX" or "ARXXXXXXXXXXXXXXXXXXXX"',
    }),
  targetCountries: z
    .array(z.string())
    .min(1, "Select at least one target country"),
  targetLanguages: z
    .array(z.string())
    .min(1, "Select at least one target language"),
  niche: z.string().min(1, "Niche is required"),
  industry: z.string().min(1, "Industry is required"),
  status: z.enum(["Active", "Inactive", "Monitoring"]),
});

type CompetitorFormValues = z.infer<typeof competitorFormSchema>;

interface CompetitorFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (competitor: Omit<Competitor, "id">) => void;
  competitor?: Competitor | null;
  mode: "create" | "edit";
}

export function CompetitorFormDialog({
  open,
  onOpenChange,
  onSubmit,
  competitor,
  mode,
}: CompetitorFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { correlationId } = useCompetitors();

  // Convert constants to MultiSelect options
  const countryOptions: MultiSelectOption[] = COUNTRIES.map((c) => ({
    value: c.code,
    label: c.label,
  }));

  const languageOptions: MultiSelectOption[] = LANGUAGES.map((l) => ({
    value: l.code,
    label: l.label,
  }));

  const form = useForm<CompetitorFormValues>({
    resolver: zodResolver(competitorFormSchema),
    defaultValues: {
      name: "",
      website: "",
      googleAdvertiserId: "",
      targetCountries: [],
      targetLanguages: [],
      niche: "",
      industry: "",
      status: "Active",
    },
  });

  // Reset form when competitor changes or dialog opens
  useEffect(() => {
    if (open) {
      logFormInteraction('CompetitorForm', mode, 'open', {
        correlationId,
        competitorId: competitor?.id,
        competitorName: competitor?.name,
      });
    }

    if (competitor && mode === "edit") {
      form.reset({
        name: competitor.name,
        website: competitor.domain,
        googleAdvertiserId: competitor.googleAdvertiserId,
        targetCountries: competitor.targetCountries,
        targetLanguages: competitor.targetLanguages,
        niche: competitor.niche,
        industry: competitor.industry,
        status: competitor.status,
      });
    } else if (mode === "create") {
      form.reset({
        name: "",
        website: "",
        googleAdvertiserId: "",
        targetCountries: [],
        targetLanguages: [],
        niche: "",
        industry: "",
        status: "Active",
      });
    }
  }, [competitor, mode, form, open, correlationId]);

  const handleFormSubmit = async (values: CompetitorFormValues) => {
    setIsSubmitting(true);

    // Validate the form
    const validationErrors = Object.keys(form.formState.errors);
    if (validationErrors.length > 0) {
      logger.warn('Form validation failed', {
        correlationId,
        formName: 'CompetitorForm',
        formMode: mode,
        validationErrors,
      });
    }

    try {
      logFormInteraction('CompetitorForm', mode, 'submit', {
        correlationId,
        competitorId: competitor?.id,
        competitorName: values.name,
      });

      const domain = normalizeDomain(values.website);
      const competitorData: Omit<Competitor, "id"> = {
        name: values.name,
        website: `https://${domain}`,
        domain: domain,
        googleAdvertiserId: values.googleAdvertiserId,
        targetCountries: values.targetCountries,
        targetLanguages: values.targetLanguages,
        niche: values.niche,
        industry: values.industry,
        status: values.status,
        lastAnalysisDate: competitor?.lastAnalysisDate,
        isMonitoring: values.status === 'Active' || values.status === 'Monitoring',
      };

      onSubmit(competitorData);

      logFormInteraction('CompetitorForm', mode, 'close', {
        correlationId,
        competitorId: competitor?.id,
      });

      onOpenChange(false);
      form.reset();
    } catch (error) {
      logger.error("Error submitting competitor form", {
        correlationId,
        error,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        failedOperation: 'form-submit',
        formName: 'CompetitorForm',
        formMode: mode,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Add New Competitor" : "Edit Competitor"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Enter the details of the new competitor to add to your tracking list."
              : "Update the competitor information below."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleFormSubmit)}
            className="space-y-6"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Example Inc." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="website"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Website Domain</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="example.com"
                      {...field}
                      onBlur={(e) => {
                        const normalized = normalizeDomain(e.target.value);
                        field.onChange(normalized);
                        field.onBlur();
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    Enter the domain without https:// (e.g., example.com)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="googleAdvertiserId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Google Advertiser ID</FormLabel>
                  <FormControl>
                    <Input placeholder="AR-1234567890 or AR07273534039263281153" {...field} />
                  </FormControl>
                  <FormDescription>
                    Format: AR-XXXXXXXXXX (10 digits) or ARXXXXXXXXXXXXXXXXXXXX (20 digits)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="industry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select industry" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {INDUSTRIES.map((industry) => (
                          <SelectItem key={industry} value={industry}>
                            {industry}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="niche"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Niche</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select niche" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {NICHES.map((niche) => (
                          <SelectItem key={niche} value={niche}>
                            {niche}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="targetCountries"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Target Countries</FormLabel>
                  <FormControl>
                    <MultiSelect
                      options={countryOptions}
                      selected={field.value}
                      onChange={field.onChange}
                      placeholder="Select target countries..."
                      emptyText="No countries found."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="targetLanguages"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Target Languages</FormLabel>
                  <FormControl>
                    <MultiSelect
                      options={languageOptions}
                      selected={field.value}
                      onChange={field.onChange}
                      placeholder="Select target languages..."
                      emptyText="No languages found."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                      <SelectItem value="Monitoring">Monitoring</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                <Save className="h-4 w-4 mr-2" />
                {isSubmitting
                  ? mode === "create"
                    ? "Adding..."
                    : "Updating..."
                  : mode === "create"
                  ? "Add Competitor"
                  : "Update Competitor"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
