"use client";

import type { ReactElement, ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface SongPickerTab {
  value: string;
  label: ReactNode;
  content: ReactNode;
}

interface SongPickerDialogProps {
  /** The button that opens the dialog. */
  trigger: ReactElement;
  /** The trigger's text and icon. */
  triggerContent: ReactNode;
  title: string;
  description: ReactNode;
  /** One tab per way to pick a song; the first is open first. */
  tabs: SongPickerTab[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * A dialog with a tab per way to pick a song (agenda, music catalog, by hand):
 * the song agenda's "Suggest a song" and the session editor's "Add song" (#94).
 */
export const SongPickerDialog = ({
  trigger,
  triggerContent,
  title,
  description,
  tabs,
  open,
  onOpenChange,
}: SongPickerDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogTrigger render={trigger}>{triggerContent}</DialogTrigger>
    <DialogContent>
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{description}</DialogDescription>
      <Tabs defaultValue={tabs[0]?.value}>
        <TabsList>
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            {tab.content}
          </TabsContent>
        ))}
      </Tabs>
    </DialogContent>
  </Dialog>
);
