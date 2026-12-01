'use client';

import React, { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ipcData,
  constitutionArticles,
  constitutionParts,
  constitutionSchedules,
  constitutionAmendments,
} from '@/lib/legal-data';
import { Button } from '@/components/ui/button';
import { Search, X } from 'lucide-react';

export default function LegalReferencePage() {
  const [activeTab, setActiveTab] = useState('ipc');
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();

  const filteredIpc = useMemo(
    () =>
      ipcData.filter(
        (item) =>
          item.section.toLowerCase().includes(normalizedQuery) ||
          item.description.toLowerCase().includes(normalizedQuery)
      ),
    [normalizedQuery]
  );

  const filteredArticles = useMemo(
    () =>
      constitutionArticles.filter(
        (item) =>
          item.article.toLowerCase().includes(normalizedQuery) ||
          item.description.toLowerCase().includes(normalizedQuery)
      ),
    [normalizedQuery]
  );

  const filteredParts = useMemo(
    () =>
      constitutionParts.filter(
        (item) =>
          item.part.toLowerCase().includes(normalizedQuery) ||
          item.description.toLowerCase().includes(normalizedQuery)
      ),
    [normalizedQuery]
  );

  const filteredSchedules = useMemo(
    () =>
      constitutionSchedules.filter(
        (item) =>
          item.schedule.toLowerCase().includes(normalizedQuery) ||
          item.description.toLowerCase().includes(normalizedQuery)
      ),
    [normalizedQuery]
  );

  const filteredAmendments = useMemo(
    () =>
      constitutionAmendments.filter(
        (item) =>
          item.amendment.toLowerCase().includes(normalizedQuery) ||
          item.description.toLowerCase().includes(normalizedQuery)
      ),
    [normalizedQuery]
  );

  const renderList = (
    data: { [key: string]: string }[],
    keyName: string,
    keyDescription: string
  ) => (
    <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-4">
      {data.length > 0 ? (
        data.map((item) => (
          <Card key={item[keyName]} className="bg-card/50">
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                {item[keyName]}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {item[keyDescription]}
              </p>
            </CardContent>
          </Card>
        ))
      ) : (
        <p className="text-center text-muted-foreground py-10">
          No results found for &apos;{query}&apos;.
        </p>
      )}
    </div>
  );

  const searchPlaceholders: Record<string, string> = {
    ipc: "Search IPC (e.g. 302 or 'murder')",
    articles: 'Search Article (e.g. Article 21)',
    parts: 'Search Part (e.g. Part III)',
    schedules: 'Search Schedule (e.g. Eighth)',
    amendments: 'Search Amendment (e.g. 42nd)',
  };

  return (
    <main>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3 text-2xl">
            📘 Legal Reference Database
          </CardTitle>
          <CardDescription>
            Search the Constitution of India &amp; Indian Penal Code (IPC).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs
            defaultValue="ipc"
            className="w-full"
            onValueChange={setActiveTab}
          >
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
              <TabsList className="grid grid-cols-2 sm:grid-cols-5 w-full sm:w-auto h-auto">
                <TabsTrigger value="ipc">
                  IPC ({filteredIpc.length})
                </TabsTrigger>
                <TabsTrigger value="articles">
                  Articles ({filteredArticles.length})
                </TabsTrigger>
                <TabsTrigger value="parts">
                  Parts ({filteredParts.length})
                </TabsTrigger>
                <TabsTrigger value="schedules">
                  Schedules ({filteredSchedules.length})
                </TabsTrigger>
                <TabsTrigger value="amendments">
                  Amendments ({filteredAmendments.length})
                </TabsTrigger>
              </TabsList>
              <div className="w-full sm:w-auto sm:max-w-xs flex gap-2 items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder={searchPlaceholders[activeTab]}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pl-9 pr-8 bg-transparent"
                  />
                  {query && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <TabsContent value="ipc">
              {renderList(filteredIpc, 'section', 'description')}
            </TabsContent>
            <TabsContent value="articles">
              {renderList(filteredArticles, 'article', 'description')}
            </TabsContent>
            <TabsContent value="parts">
              {renderList(filteredParts, 'part', 'description')}
            </TabsContent>
            <TabsContent value="schedules">
              {renderList(filteredSchedules, 'schedule', 'description')}
            </TabsContent>
            <TabsContent value="amendments">
              {renderList(filteredAmendments, 'amendment', 'description')}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </main>
  );
}
