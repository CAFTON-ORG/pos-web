"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { ROUTES } from "@/constants/routes";
import { StaticModals } from "@/lib/modal-frame";
import { openBusinessDialog, useBusinessDialog, type BusinessDialogView } from "../lib/business-dialog";
import { BusinessList } from "./business-picker";
import { AFTER_CREATE, ApprovalNotice, NewBusinessFields, useNewBusinessForm } from "./new-business-form";

const close = () => openBusinessDialog(null);

/**
 * The business modals inside the app (pos-web#174): "All businesses" (your
 * businesses and invitations, to switch or join) and "Create business".
 * Opened with openBusinessDialog from the sidebar's switcher and Settings →
 * Business; "Create a business" in the first swaps the modal to the second.
 * Mounted once by the dashboard layout, outside what a business switch
 * reloads, so the modal can close itself once the new business is in.
 */
export function BusinessDialogs() {
  const view = useBusinessDialog();
  const pathname = usePathname();
  // The view shown while the modal fades out, and a fresh form each time it opens.
  const [state, setState] = useState<{ view: BusinessDialogView | null; last: BusinessDialogView; opens: number }>({
    view: null,
    last: "all",
    opens: 0,
  });
  if (view !== state.view) {
    setState({ view, last: view ?? state.last, opens: state.view === null && view ? state.opens + 1 : state.opens });
  }
  const shown = view ?? state.last;

  const dialog = (
    <Dialog open={!!view} onOpenChange={(open) => !open && close()}>
      <DialogContent size={shown === "new" ? "2xl" : "lg"}>
        {shown === "new" ? <CreateBusiness key={state.opens} /> : <AllBusinesses />}
      </DialogContent>
    </Dialog>
  );
  // Over the Register nothing moves (#47).
  return pathname === ROUTES.register ? <StaticModals>{dialog}</StaticModals> : dialog;
}

function AllBusinesses() {
  const router = useRouter();
  return (
    <>
      <DialogHeader>
        <DialogTitle>Your businesses</DialogTitle>
        <DialogDescription>Switch to another business, or answer an invitation.</DialogDescription>
      </DialogHeader>
      <DialogBody>
        <BusinessList
          onCurrent={close}
          onEntered={() => {
            close();
            router.push(ROUTES.dashboard);
          }}
        />
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={() => openBusinessDialog("new")}>
          <Plus data-icon="inline-start" />
          Create a business
        </Button>
      </DialogFooter>
    </>
  );
}

function CreateBusiness() {
  const router = useRouter();
  const { form, onSubmit, pending, formError, needsApproval, submitLabel } = useNewBusinessForm(
    () => {
      close();
      router.push(AFTER_CREATE);
    },
    // Sent for approval: back to the list, which shows it waiting.
    () => openBusinessDialog("all"),
  );
  return (
    <>
      <DialogHeader>
        <DialogTitle>Create a business</DialogTitle>
        <DialogDescription>
          It has its own products, stock, staff and sales. You can change all of this later in Settings.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={onSubmit} noValidate className="contents">
        <DialogBody>
          <div className="flex flex-col gap-8">
            {needsApproval && <ApprovalNotice />}
            <NewBusinessFields form={form} formError={formError} />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            {submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
