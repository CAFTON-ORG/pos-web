"use client";

import { useState } from "react";
import { Search, UserPlus, UserRound } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { customerHooks } from "@/features/customers/hooks/use-customers";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ApiError } from "@/lib/api/client";
import type { CartCustomer } from "../types";

const DIGITS = /^[\d\s+-]+$/;

/**
 * Attaches a customer to the sale: find them by name or phone, or quick-add
 * one with a name and phone. Optional: a sale never needs one. No motion,
 * like the rest of the Register (#47).
 */
export function CustomerDialog({
  open,
  current,
  onPick,
  onOpenChange,
}: {
  open: boolean;
  current: CartCustomer | null;
  onPick: (customer: CartCustomer | null) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [text, setText] = useState("");
  const [adding, setAdding] = useState(false);
  const search = useDebouncedValue(text.trim(), 200);
  const { data, isFetching } = customerHooks.useList(
    { page: 1, pageSize: 8, search, status: "ACTIVE" },
    open && search.length > 0,
  );
  const matches = search ? (data?.items ?? []) : [];

  const pick = (c: { id: string; name: string; phone: string | null }) =>
    onPick({ id: c.id, name: c.name, phone: c.phone });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{adding ? "New customer" : "Customer"}</DialogTitle>
          <DialogDescription>
            {adding
              ? "Just a name and phone number. Anything else can be added later under Customers."
              : "Find them by name or phone number. A sale doesn't need one."}
          </DialogDescription>
        </DialogHeader>

        {adding ? (
          <QuickAdd
            // What was typed in the search goes where it belongs.
            initialName={DIGITS.test(text) ? "" : text.trim()}
            initialPhone={DIGITS.test(text) ? text.trim() : ""}
            onAdded={pick}
            onBack={() => setAdding(false)}
          />
        ) : (
          <>
            <DialogBody>
              <div className="flex flex-col gap-3">
                <InputGroup>
                  <InputGroupAddon>
                    <Search />
                  </InputGroupAddon>
                  <InputGroupInput
                    autoFocus
                    aria-label="Name or phone number"
                    placeholder="Name or phone number"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    onKeyDown={(event) => {
                      // Enter takes the only match, like scanning a code.
                      if (event.key === "Enter" && matches.length === 1) {
                        event.preventDefault();
                        pick(matches[0]);
                      }
                    }}
                  />
                  {isFetching && (
                    <InputGroupAddon align="inline-end">
                      <Spinner />
                    </InputGroupAddon>
                  )}
                </InputGroup>

                {matches.length > 0 && (
                  <ItemGroup>
                    {matches.map((c) => (
                      <Item
                        key={c.id}
                        size="sm"
                        variant={c.id === current?.id ? "muted" : "outline"}
                        render={<button type="button" onClick={() => pick(c)} />}
                      >
                        <ItemMedia variant="icon">
                          <UserRound />
                        </ItemMedia>
                        <ItemContent>
                          <ItemTitle>{c.name}</ItemTitle>
                          {(c.phone || c.email) && <ItemDescription>{c.phone ?? c.email}</ItemDescription>}
                        </ItemContent>
                      </Item>
                    ))}
                  </ItemGroup>
                )}
                {search && !isFetching && matches.length === 0 && (
                  <p className="text-sm text-muted-foreground">No customer matches &ldquo;{search}&rdquo;.</p>
                )}
              </div>
            </DialogBody>
            <DialogFooter>
              {current && (
                <Button type="button" variant="ghost" className="sm:mr-auto" onClick={() => onPick(null)}>
                  Remove {current.name}
                </Button>
              )}
              <Button type="button" variant="outline" onClick={() => setAdding(true)}>
                <UserPlus data-icon="inline-start" />
                New customer
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function QuickAdd({
  initialName,
  initialPhone,
  onAdded,
  onBack,
}: {
  initialName: string;
  initialPhone: string;
  onAdded: (customer: { id: string; name: string; phone: string | null }) => void;
  onBack: () => void;
}) {
  const create = customerHooks.useCreate();
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const problems = {
    name: name.trim() ? null : "Enter their name.",
    phone: !phone.trim() || DIGITS.test(phone.trim()) ? null : "Enter digits only, like 0917 123 4567.",
  };

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    setServerError(null);
    if (problems.name || problems.phone) return;
    try {
      onAdded(await create.mutateAsync({ name: name.trim(), phone: phone.trim() || null }));
    } catch (error) {
      setServerError(error instanceof ApiError ? error.message : "Couldn't add them. Please try again.");
    }
  }

  return (
    <form onSubmit={save} noValidate className="contents">
      <DialogBody>
        <FieldGroup className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={submitted && !!problems.name}>
            <FieldLabel htmlFor="customer-name">Name</FieldLabel>
            <Input
              id="customer-name"
              autoFocus={!initialName}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {submitted && problems.name && <FieldError>{problems.name}</FieldError>}
          </Field>
          <Field data-invalid={submitted && !!problems.phone}>
            <FieldLabel htmlFor="customer-phone">Phone</FieldLabel>
            <Input
              id="customer-phone"
              autoFocus={!!initialName}
              inputMode="tel"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            {submitted && problems.phone && <FieldError>{problems.phone}</FieldError>}
          </Field>
        </FieldGroup>
        {serverError && <p className="text-sm text-destructive">{serverError}</p>}
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="ghost" className="sm:mr-auto" onClick={onBack}>
          Back to search
        </Button>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending && <Spinner data-icon="inline-start" />}
          Add and attach
        </Button>
      </DialogFooter>
    </form>
  );
}
