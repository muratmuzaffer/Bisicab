import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { ParsedShiftRow } from '@/lib/types';
import { isAdminAuthed } from '@/lib/admin-auth';
import { saveLocalSchedule } from '@/lib/local-schedule-store';
import { dedupeParsedRows } from '@/lib/dedupe';

function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, key);
}

function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/** Supabase Storage key: ASCII + tire; Türkçe karakter/boşluk Invalid key hatası verir. */
function sanitizeStorageFilename(filename: string): string {
  const base = filename.replace(/\.pdf$/i, '');
  const ascii = base
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${ascii || 'vardiya'}.pdf`;
}

export async function POST(request: Request) {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const form = await request.formData();
  const year = parseInt(String(form.get('year')), 10);
  const month = parseInt(String(form.get('month')), 10);
  const title = String(form.get('title') ?? '');
  const published = form.get('published') === 'true';
  const entriesJson = String(form.get('entries') ?? '[]');
  const pdfFile = form.get('pdf') as File | null;

  let entries: ParsedShiftRow[];
  try {
    entries = JSON.parse(entriesJson);
  } catch {
    return NextResponse.json({ error: 'Invalid entries JSON' }, { status: 400 });
  }

  const uniqueEntries = dedupeParsedRows(entries);
  const removedDuplicates = entries.length - uniqueEntries.length;

  let pdfBuffer: Buffer | undefined;
  let pdfFilename: string | undefined;
  if (pdfFile) {
    pdfBuffer = Buffer.from(await pdfFile.arrayBuffer());
    pdfFilename = pdfFile.name;
  }

  let savedLocal = false;
  if (!process.env.VERCEL) {
    await saveLocalSchedule(year, month, title, uniqueEntries, published, pdfBuffer, pdfFilename);
    savedLocal = true;
  }

  let storage: 'supabase' | 'local' = savedLocal ? 'local' : 'supabase';
  let supabaseError: string | null = null;

  if (isSupabaseConfigured()) {
    try {
      const supabase = getServiceClient();
      let pdfUrl: string | null = null;

      if (pdfBuffer && pdfFilename) {
        // Storage path must be ASCII-only. Keep original name only in DB (pdf_filename).
        const safeName = sanitizeStorageFilename(pdfFilename);
        const storagePath = `${year}/${String(month).padStart(2, '0')}/${Date.now()}-${safeName}`;
        const { error: uploadError } = await supabase.storage
          .from('shift-schedules')
          .upload(storagePath, pdfBuffer, {
            contentType: 'application/pdf',
            upsert: true,
            cacheControl: '3600',
          });

        if (uploadError) {
          const hint = /row-level security|RLS|policy/i.test(uploadError.message)
            ? ' Supabase SQL Editor’da 0034_shift_schedules_storage.sql migration’ını çalıştırın.'
            : '';
          throw new Error(`PDF yüklenemedi: ${uploadError.message}.${hint}`);
        }

        const { data: urlData } = supabase.storage.from('shift-schedules').getPublicUrl(storagePath);
        pdfUrl = urlData.publicUrl;
      }

      const { data: existing, error: existingError } = await supabase
        .from('shift_schedule_months')
        .select('id')
        .eq('year', year)
        .eq('month', month)
        .maybeSingle();

      if (existingError) throw new Error(existingError.message);

      let monthId: string;

      if (existing) {
        monthId = existing.id;
        const { error: updateError } = await supabase
          .from('shift_schedule_months')
          .update({
            title: title || `${year}-${month} Vardiya`,
            pdf_url: pdfUrl,
            pdf_filename: pdfFilename ?? null,
            published,
            updated_at: new Date().toISOString(),
          })
          .eq('id', monthId);

        if (updateError) throw new Error(updateError.message);

        const { error: deleteError } = await supabase
          .from('shift_schedule_entries')
          .delete()
          .eq('schedule_month_id', monthId);

        if (deleteError) throw new Error(deleteError.message);
      } else {
        const { data: inserted, error } = await supabase
          .from('shift_schedule_months')
          .insert({
            year,
            month,
            title: title || `${year}-${month} Vardiya`,
            pdf_url: pdfUrl,
            pdf_filename: pdfFilename ?? null,
            published,
          })
          .select('id')
          .single();

        if (error || !inserted) {
          throw new Error(error?.message ?? 'Ay kaydı oluşturulamadı');
        }
        monthId = inserted.id;
      }

      if (uniqueEntries.length > 0) {
        const rows = uniqueEntries.map((e: ParsedShiftRow) => ({
          schedule_month_id: monthId,
          driver_name: e.driverName,
          shift_date: e.shiftDate,
          start_time: e.startTime ?? null,
          end_time: e.endTime ?? null,
          duration_hours: e.durationHours,
          slot_label: e.slotLabel ?? (e.durationHours === 4 ? '4s' : '8s'),
        }));

        const { error: insertError } = await supabase.from('shift_schedule_entries').insert(rows);
        if (insertError) throw new Error(insertError.message);
      }

      storage = 'supabase';
    } catch (err) {
      supabaseError = err instanceof Error ? err.message : 'Supabase kayıt hatası';
      if (process.env.VERCEL || !savedLocal) {
        return NextResponse.json({ error: supabaseError }, { status: 500 });
      }
    }
  } else if (process.env.VERCEL) {
    return NextResponse.json(
      { error: 'Supabase yapılandırılmamış. Vercel üzerinde yayın için Supabase gerekli.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    count: uniqueEntries.length,
    removedDuplicates,
    year,
    month,
    storage,
    supabaseError,
    message: `${year}-${String(month).padStart(2, '0')} çizelgesi kaydedildi (${storage}).`,
  });
}

export const runtime = 'nodejs';
