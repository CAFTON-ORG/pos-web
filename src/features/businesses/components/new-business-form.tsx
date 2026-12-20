"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Building2, MapPin, Phone, ReceiptText, ShieldCheck, Store } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { FloatingLabelInput } from "@/components/shared/floating-label-input";
import { SplashScreen } from "@/components/shared/splash-screen";
import { ROUTES } from "@/constants/routes";
import { FormError, errorMessage } from "@/features/auth/components/form-error";
import { useMe } from "@/features/auth/hooks/use-me";
import type { AuthResult } from "@/features/auth/types";
import { useCreateBusiness, useMyBusinesses } from "../hooks/use-businesses";
import { forgetBusinessName, rememberedBusinessName } from "../lib/pending-business-name";
import { newBusinessSchema, type NewBusinessFormInput } from "../schemas/business.schema";
import { BUSINESS_KINDS, type BusinessRequest } from "../types";

/** The browser's time zone: the business's "today", reports and receipts use it. */
function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Manila";
  } catch {
    return "Asia/Manila";
  }
}

/** Where a new business lands: the dashboard, with its getting-started list. */
export const AFTER_CREATE = `${ROUTES.dashboard}?welcome=1`;

/**
 * Creating a business (pos-web#173): the form, and creating it on submit.
 * Shared by the page (a new account's first business) and the "Create
 * business" modal inside the app. On success the session already works in
 * the new business (see useEnterSession) before `onCreated` runs.
 */
export function useNewBusinessForm(
  onCreated: (result: AuthResult) => void,
  onRequested: (request: BusinessRequest) => void,
) {
  const create = useCreateBusiness();
  const businesses = useMyBusinesses();
  // Everyone may own one business; another one waits for Cafton's approval.
  const needsApproval = (businesses.data ?? []).some((b) => b.role === "OWNER");
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<NewBusinessFormInput>({
    resolver: zodResolver(newBusinessSchema),
    defaultValues: {
      name: "",
      kind: "CAFE",
      sampleCategories: true,
      locationName: "Main store",
      address: "",
      phone: "",
      vatRegistered: false,
      tin: "",
    },
  });

  // The name typed on the landing page's sign-up form, if there was one.
  useEffect(() => {
    const remembered = rememberedBusinessName();
    if (remembered && !form.getValues("name")) form.setValue("name", remembered);
  }, [form]);

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    create.mutate(
      {
        name: values.name,
        timezone: browserTimeZone(),
        locationName: values.locationName,
        address: values.address || null,
        phone: values.phone || null,
        tin: values.tin || null,
        vatRegistered: values.vatRegistered,
        ...(values.sampleCategories && { sampleCategories: values.kind }),
      },
      {
        onSuccess: (result) => {
          forgetBusinessName();
          if ("request" in result) {
            toast.success(`${result.request.name} was sent for approval. We'll email you once it's decided.`);
            onRequested(result.request);
            return;
          }
          toast.success(`${result.user.business?.name ?? values.name} is ready.`);
          onCreated(result);
        },
        onError: (error) => setFormError(errorMessage(error)),
      },
    );
  });

  const submitLabel = create.isPending
    ? needsApproval
      ? "Sending…"
      : "Creating…"
    : needsApproval
      ? "Send for approval"
      : "Create business";

  return { form, onSubmit, pending: create.isPending, formError, needsApproval, submitLabel };
}

/** Shown above the form when the business will need Cafton's approval. */
export function ApprovalNotice() {
  return (
    <Alert>
      <ShieldCheck />
      <AlertTitle>This one needs approval</AlertTitle>
      <AlertDescription>
        You already own a business. Another one is reviewed by Cafton first: we&apos;ll email you once it&apos;s
        approved, and it shows up in your businesses.
      </AlertDescription>
    </Alert>
  );
}

/**
 * The fields: a name, what kind of business it is, its first store and how
 * it's taxed. Everything but the name can be changed later in Settings.
 */
export function NewBusinessFields({
  form,
  formError,
}: {
  form: UseFormReturn<NewBusinessFormInput>;
  formError: string | null;
}) {
  const id = useId();
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const vatRegistered = useWatch({ control, name: "vatRegistered" });

  return (
    <div className="flex flex-col gap-8">
      {formError && <FormError title="Couldn't create the business">{formError}</FormError>}

      <FieldSet>
        <FieldLegend>Your business</FieldLegend>
        <FieldGroup className="gap-4">
          <FloatingLabelInput
            label="Business name"
            autoFocus
            icon={<Building2 className="size-4" />}
            error={errors.name?.message}
            {...register("name")}
          />
          <Controller
            control={control}
            name="kind"
            render={({ field }) => (
              <RadioGroup
                value={field.value}
                onValueChange={(value) => value && field.onChange(value)}
                aria-label="What kind of business"
                className="grid-cols-1 gap-2 sm:grid-cols-3"
              >
                {BUSINESS_KINDS.map((kind) => (
                  <FieldLabel key={kind.value} htmlFor={`${id}-kind-${kind.value}`}>
                    <Field orientation="horizontal" className="items-start">
                      <FieldContent>
                        <FieldTitle>{kind.label}</FieldTitle>
                        <FieldDescription className="text-xs">{kind.description}</FieldDescription>
                      </FieldContent>
                      <RadioGroupItem value={kind.value} id={`${id}-kind-${kind.value}`} />
                    </Field>
                  </FieldLabel>
                ))}
              </RadioGroup>
            )}
          />
          <Controller
            control={control}
            name="sampleCategories"
            render={({ field }) => (
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldLabel htmlFor={`${id}-sample`}>Start with sample categories</FieldLabel>
                  <FieldDescription>A few categories for this kind of business. Rename or archive any.</FieldDescription>
                </FieldContent>
                <Switch id={`${id}-sample`} checked={field.value} onCheckedChange={(value) => field.onChange(!!value)} />
              </Field>
            )}
          />
        </FieldGroup>
      </FieldSet>

      <Separator />

      <FieldSet>
        <FieldLegend>Your first store</FieldLegend>
        <FieldDescription>Where you sell. Add more stores and warehouses later.</FieldDescription>
        <FieldGroup className="gap-4">
          <FloatingLabelInput
            label="Store name"
            icon={<Store className="size-4" />}
            error={errors.locationName?.message}
            {...register("locationName")}
          />
          <FloatingLabelInput
            label="Address (optional)"
            autoComplete="street-address"
            icon={<MapPin className="size-4" />}
            error={errors.address?.message}
            {...register("address")}
          />
          <FloatingLabelInput
            label="Phone (optional)"
            type="tel"
            autoComplete="tel"
            icon={<Phone className="size-4" />}
            error={errors.phone?.message}
            {...register("phone")}
          />
        </FieldGroup>
      </FieldSet>

      <Separator />

      <FieldSet>
        <FieldLegend>Tax and receipts</FieldLegend>
        <FieldGroup className="gap-4">
          <Controller
            control={control}
            name="vatRegistered"
            render={({ field }) => (
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldLabel htmlFor={`${id}-vat`}>VAT-registered</FieldLabel>
                  <FieldDescription>Sales show VATable sales and 12% VAT on receipts.</FieldDescription>
                </FieldContent>
                <Switch id={`${id}-vat`} checked={field.value} onCheckedChange={(value) => field.onChange(!!value)} />
              </Field>
            )}
          />
          {vatRegistered && (
            <FloatingLabelInput
              label="TIN (optional)"
              icon={<ReceiptText className="size-4" />}
              error={errors.tin?.message}
              {...register("tin")}
            />
          )}
        </FieldGroup>
      </FieldSet>
    </div>
  );
}

/**
 * Create a business, as a page: a new account's first stop (pos-web#173).
 * Inside the app, "Create business" opens the same form in a modal
 * (BusinessDialogs). On success the dashboard opens with a short
 * getting-started list.
 */
export function NewBusinessForm() {
  const router = useRouter();
  const { data: me } = useMe();
  const businesses = useMyBusinesses();
  const [leaving, setLeaving] = useState(false);
  const { form, onSubmit, pending, formError, needsApproval, submitLabel } = useNewBusinessForm(
    () => {
      setLeaving(true);
      router.push(AFTER_CREATE);
    },
    () => router.push(me?.business ? ROUTES.dashboard : ROUTES.businesses),
  );
  const first = !me?.business && businesses.data?.length === 0;

  if (leaving) return <SplashScreen />;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">
          {first ? "Set up your business" : "Create another business"}
        </h1>
        <p className="text-sm text-muted-foreground text-pretty">
          It has its own products, stock, staff and sales. You can change all of this later in Settings.
        </p>
      </div>

      {needsApproval && <ApprovalNotice />}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-8">
        <NewBusinessFields form={form} formError={formError} />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {!first && (
            <Button
              variant="ghost"
              size="lg"
              nativeButton={false}
              render={<Link href={me?.business ? ROUTES.dashboard : ROUTES.businesses} />}
            >
              Cancel
            </Button>
          )}
          <Button type="submit" size="lg" disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            {submitLabel}
          </Button>
        </div>
      </form>
    </div>
  );
}
