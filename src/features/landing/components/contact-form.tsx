"use client";

import { useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { CircleCheck, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { apiClient } from "@/lib/api/client";
import { FormError, errorMessage } from "@/features/auth/components/form-error";

/** The same choices as pos-api's CONTACT_TOPICS. */
const TOPICS = [
  { value: "question", label: "A question about Cafton POS" },
  { value: "help", label: "Help with the app" },
  { value: "privacy", label: "Privacy or my data" },
  { value: "business", label: "Business or partnership" },
  { value: "other", label: "Something else" },
] as const;

const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(100, "Keep your name under 100 characters."),
  email: z.email("Enter a valid email address."),
  topic: z.enum(["question", "help", "privacy", "business", "other"]),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more: at least 10 characters.")
    .max(5000, "Keep it under 5,000 characters."),
  /** Hidden from people; only bots fill it in (pos-api drops those). */
  website: z.string(),
});
type ContactInput = z.infer<typeof contactSchema>;

/**
 * The contact form (`/contact`): it goes to pos-api's `POST /api/contact`,
 * which emails Cafton with replies going to the sender. Nothing is stored.
 */
export function ContactForm() {
  const id = useId();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const send = useMutation({ mutationFn: (input: ContactInput) => apiClient.post<string>("/api/contact", input) });
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", topic: "question", message: "", website: "" },
  });

  const onSubmit = handleSubmit((values) =>
    send.mutate(values, {
      onSuccess: () => {
        setSentTo(values.email);
        reset();
      },
    }),
  );

  if (sentTo) {
    return (
      <div role="status" className="flex flex-col items-start gap-4">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-muted">
          <CircleCheck aria-hidden className="size-5 text-success" />
        </span>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-xl font-semibold">Thanks, your message is on its way.</h2>
          <p className="text-muted-foreground">
            We&apos;ll reply to <span className="font-medium text-foreground">{sentTo}</span>.
          </p>
        </div>
        <Button variant="outline" onClick={() => setSentTo(null)}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {send.isError && <FormError title="Couldn't send your message">{errorMessage(send.error)}</FormError>}
      <FieldGroup className="gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.name || undefined}>
            <FieldLabel htmlFor={`${id}-name`}>Your name</FieldLabel>
            <Input
              id={`${id}-name`}
              autoComplete="name"
              aria-invalid={!!errors.name || undefined}
              className="h-11"
              {...register("name")}
            />
            {errors.name && <FieldError>{errors.name.message}</FieldError>}
          </Field>
          <Field data-invalid={!!errors.email || undefined}>
            <FieldLabel htmlFor={`${id}-email`}>Email</FieldLabel>
            <Input
              id={`${id}-email`}
              type="email"
              autoComplete="email"
              aria-invalid={!!errors.email || undefined}
              className="h-11"
              {...register("email")}
            />
            {errors.email && <FieldError>{errors.email.message}</FieldError>}
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor={`${id}-topic`}>What it&apos;s about</FieldLabel>
          <Controller
            control={control}
            name="topic"
            render={({ field }) => (
              <Select items={TOPICS} value={field.value} onValueChange={(value) => value && field.onChange(value)}>
                <SelectTrigger id={`${id}-topic`} className="w-full data-[size=default]:h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {TOPICS.map((topic) => (
                      <SelectItem key={topic.value} value={topic.value}>
                        {topic.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
        </Field>
        <Field data-invalid={!!errors.message || undefined}>
          <FieldLabel htmlFor={`${id}-message`}>Message</FieldLabel>
          <Textarea
            id={`${id}-message`}
            rows={6}
            aria-invalid={!!errors.message || undefined}
            className="min-h-36"
            {...register("message")}
          />
          {errors.message && <FieldError>{errors.message.message}</FieldError>}
        </Field>
        {/* The spam trap: off-screen, out of the tab order and hidden from screen readers. */}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor={`${id}-website`}>Leave this empty</label>
          <input id={`${id}-website`} tabIndex={-1} autoComplete="off" {...register("website")} />
        </div>
      </FieldGroup>
      <Button type="submit" size="lg" disabled={send.isPending} className="h-11 self-start rounded-full px-6">
        {send.isPending ? <Spinner data-icon="inline-start" /> : <Send data-icon="inline-start" />}
        {send.isPending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
