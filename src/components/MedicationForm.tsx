// src/components/MedicationForm.tsx (corrigido)
import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Switch,
  Image,
} from 'react-native'
import { format, addDays } from 'date-fns'
import type { DosageForm, Medication, Schedule } from '@/types/api'
import { useCategories } from '@/hooks/useCategories'
import { useImageUpload } from '@/hooks/useImageUpload'
import { buildInstructions, isValidDoseAmount, parseDoseAmount } from '@/components/medication-form-utils'
import { colors, spacing, radius, typography, weights, sizes } from '@/theme'

// ─── Tipos internos do formulário ─────────────────────────────────────────────

export interface MedicationFormValues {
  name: string
  doseAmount: string       // string in form, converted to number on submit
  doseUnit: string
  dosageForm: DosageForm | null
  imageUrl: string | null
  color: string | null
  instructions: string | null
  description: string
  categoryId: string
  schedule: Schedule
}

interface Props {
  initialValues?: Partial<Medication>
  onSubmit: (values: MedicationFormValues) => Promise<void>
  submitLabel: string
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const DOSAGE_FORMS: Array<{ value: DosageForm; label: string }> = [
  { value: 'tablet', label: 'Comprimido' },
  { value: 'capsule', label: 'Cápsula' },
  { value: 'liquid', label: 'Líquido' },
  { value: 'injection', label: 'Injeção' },
  { value: 'cream', label: 'Creme' },
  { value: 'drops', label: 'Gotas' },
  { value: 'inhaler', label: 'Inalador' },
  { value: 'patch', label: 'Adesivo' },
]

const SCHEDULE_TYPES: Array<{ value: Schedule['type']; label: string; description: string }> = [
  { value: 'ONCE', label: 'Dose única', description: 'Administrado uma única vez' },
  { value: 'DAILY', label: 'Diário', description: 'Todos os dias nos horários definidos' },
  { value: 'WEEKLY', label: 'Semanal', description: 'Em dias específicos da semana' },
  { value: 'INTERVAL', label: 'Intervalo', description: 'A cada X horas continuamente' },
]

const DAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

const INTERVAL_OPTIONS = [4, 6, 8, 12, 24]

const MEDICATION_COLORS: Array<{ hex: string; name: string }> = [
  { hex: '#EF4444', name: 'Vermelho' },
  { hex: '#F97316', name: 'Laranja' },
  { hex: '#EAB308', name: 'Amarelo' },
  { hex: '#22C55E', name: 'Verde' },
  { hex: '#14B8A6', name: 'Turquesa' },
  { hex: '#3B82F6', name: 'Azul' },
  { hex: '#6366F1', name: 'Índigo' },
  { hex: '#A855F7', name: 'Roxo' },
  { hex: '#EC4899', name: 'Rosa' },
  { hex: '#78716C', name: 'Cinza' },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

function defaultSchedule(): Schedule {
  return {
    type: 'DAILY',
    times: ['08:00'],
    startDate: new Date().toISOString(),
  }
}

function parseInitialValues(initial?: Partial<Medication>): MedicationFormValues {
  return {
    name: initial?.name ?? '',
    doseAmount: initial?.doseAmount?.toString() ?? '',
    doseUnit: initial?.doseUnit ?? '',
    dosageForm: initial?.dosageForm ?? null,
    imageUrl: initial?.imageUrl ?? null,
    color: initial?.color ?? null,
    instructions: initial?.instructions ?? null,
    description: initial?.description ?? '',
    categoryId: initial?.categoryId ?? '',
    schedule: initial?.schedule ?? defaultSchedule(),
  }
}

// ─── Componente de seleção de horário ─────────────────────────────────────────

function TimeSelector({
  times,
  onChange,
}: {
  times: string[]
  onChange: (times: string[]) => void
}) {
  const [newHour, setNewHour] = useState('08')
  const [newMinute, setNewMinute] = useState('00')

  function addTime() {
    const h = newHour.padStart(2, '0')
    const m = newMinute.padStart(2, '0')
    const hNum = parseInt(h, 10)
    const mNum = parseInt(m, 10)

    if (hNum < 0 || hNum > 23 || mNum < 0 || mNum > 59) {
      Alert.alert('Horário inválido', 'Use formato HH:MM (ex: 08:30)')
      return
    }

    const time = `${h}:${m}`
    if (times.includes(time)) {
      Alert.alert('Horário duplicado', 'Este horário já foi adicionado.')
      return
    }

    const sorted = [...times, time].sort()
    onChange(sorted)
  }

  function removeTime(t: string) {
    if (times.length === 1) {
      Alert.alert('Mínimo 1 horário', 'É necessário pelo menos um horário.')
      return
    }
    onChange(times.filter((x) => x !== t))
  }

  return (
    <View>
      <Text style={styles.fieldLabel}>Horários</Text>

      <View style={styles.timesRow}>
        {times.map((t) => (
          <TouchableOpacity
            key={t}
            style={styles.timeBadge}
            onPress={() => removeTime(t)}
          >
            <Text style={styles.timeBadgeText}>{t}</Text>
            <Text style={styles.timeBadgeRemove}> ✕</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.timeInputRow}>
        <TextInput
          style={[styles.input, styles.timeInput]}
          value={newHour}
          onChangeText={(v) => setNewHour(v.replace(/\D/g, '').substring(0, 2))}
          keyboardType="number-pad"
          maxLength={2}
          placeholder="HH"
          placeholderTextColor={colors.textMuted}
        />
        <Text style={styles.timeSeparator}>:</Text>
        <TextInput
          style={[styles.input, styles.timeInput]}
          value={newMinute}
          onChangeText={(v) => setNewMinute(v.replace(/\D/g, '').substring(0, 2))}
          keyboardType="number-pad"
          maxLength={2}
          placeholder="MM"
          placeholderTextColor={colors.textMuted}
        />
        <TouchableOpacity style={styles.addTimeBtn} onPress={addTime}>
          <Text style={styles.addTimeBtnText}>+ Adicionar</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

// ─── Componente de entrada de dose ────────────────────────────────────────────

function DoseInput({
  doseAmount,
  doseUnit,
  onChangeDoseAmount,
  onChangeDoseUnit,
}: {
  doseAmount: string
  doseUnit: string
  onChangeDoseAmount: (value: string) => void
  onChangeDoseUnit: (value: string) => void
}) {
  return (
    <View>
      <Text style={styles.fieldLabel}>Dose (opcional)</Text>
      <View style={styles.doseRow}>
        <TextInput
          style={[styles.input, styles.doseAmountInput]}
          value={doseAmount}
          onChangeText={onChangeDoseAmount}
          placeholder="0"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
          accessibilityLabel="Quantidade da dose"
        />
        <TextInput
          style={[styles.input, styles.doseUnitInput]}
          value={doseUnit}
          onChangeText={onChangeDoseUnit}
          placeholder="mg, ml, gotas"
          placeholderTextColor={colors.textMuted}
          maxLength={20}
          accessibilityLabel="Unidade da dose"
        />
      </View>
    </View>
  )
}

// ─── Componente de seleção de forma farmacêutica ──────────────────────────────

function DosageFormSelector({
  selected,
  onChange,
}: {
  selected: DosageForm | null
  onChange: (value: DosageForm | null) => void
}) {
  return (
    <View>
      <Text style={styles.fieldLabel}>Forma farmacêutica (opcional)</Text>
      <View style={styles.dosageFormRow}>
        {DOSAGE_FORMS.map((form) => {
          const isSelected = selected === form.value
          return (
            <TouchableOpacity
              key={form.value}
              style={[
                styles.dosageFormChip,
                isSelected && styles.dosageFormChipActive,
              ]}
              onPress={() => onChange(isSelected ? null : form.value)}
              accessibilityLabel={`${form.label}, ${isSelected ? 'selecionado' : 'não selecionado'}`}
              accessibilityRole="button"
            >
              <Text
                style={[
                  styles.dosageFormChipText,
                  isSelected && styles.dosageFormChipTextActive,
                ]}
              >
                {form.label}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}

// ─── Componente de upload de imagem ───────────────────────────────────────────

function ImageUploader({
  imageUrl,
  uploading,
  onPickImage,
  onRemoveImage,
}: {
  imageUrl: string | null
  uploading: boolean
  onPickImage: () => void
  onRemoveImage: () => void
}) {
  if (uploading) {
    return (
      <View style={styles.imageUploadArea}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.imageUploadText}>Enviando imagem...</Text>
      </View>
    )
  }

  if (imageUrl) {
    return (
      <View style={styles.imagePreviewContainer}>
        <Image
          source={{ uri: imageUrl }}
          style={styles.imageThumbnail}
          resizeMode="cover"
          accessibilityLabel="Imagem do medicamento"
        />
        <TouchableOpacity
          style={styles.imageRemoveBtn}
          onPress={onRemoveImage}
          accessibilityLabel="Remover imagem"
        >
          <Text style={styles.imageRemoveBtnText}>✕</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <TouchableOpacity
      style={styles.imageUploadArea}
      onPress={onPickImage}
      accessibilityLabel="Adicionar imagem do medicamento"
    >
      <Text style={styles.imageUploadIcon}>📷</Text>
      <Text style={styles.imageUploadText}>Toque para adicionar foto</Text>
    </TouchableOpacity>
  )
}

// ─── Componente de paleta de cores ────────────────────────────────────────────

function ColorPalette({
  selectedColor,
  onSelect,
}: {
  selectedColor: string | null
  onSelect: (color: string | null) => void
}) {
  const isKnownColor = selectedColor
    ? MEDICATION_COLORS.some((c) => c.hex === selectedColor)
    : true

  return (
    <View>
      <Text style={styles.fieldLabel}>Cor (opcional)</Text>
      <View style={styles.colorPaletteRow}>
        {MEDICATION_COLORS.map((color) => {
          const isSelected = isKnownColor && selectedColor === color.hex
          return (
            <TouchableOpacity
              key={color.hex}
              style={[
                styles.colorSwatch,
                { backgroundColor: color.hex },
                isSelected && styles.colorSwatchSelected,
              ]}
              onPress={() => onSelect(isSelected ? null : color.hex)}
              accessibilityLabel={color.name}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
            >
              {isSelected && (
                <Text style={styles.colorSwatchCheckmark}>✓</Text>
              )}
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}

// ─── Constantes de instruções ─────────────────────────────────────────────────

const PREDEFINED_INSTRUCTIONS = [
  'Tomar com água',
  'Tomar em jejum',
  'Tomar após refeição',
  'Não mastigar',
  'Manter refrigerado',
]

// ─── Componente de seleção de instruções ──────────────────────────────────────

function InstructionSelector({
  selectedOptions,
  customText,
  onChangeSelectedOptions,
  onChangeCustomText,
}: {
  selectedOptions: string[]
  customText: string
  onChangeSelectedOptions: (options: string[]) => void
  onChangeCustomText: (text: string) => void
}) {
  function toggleOption(option: string) {
    if (selectedOptions.includes(option)) {
      onChangeSelectedOptions(selectedOptions.filter((o) => o !== option))
    } else {
      onChangeSelectedOptions([...selectedOptions, option])
    }
  }

  return (
    <View>
      <Text style={styles.fieldLabel}>Instruções (opcional)</Text>
      <View style={styles.instructionChipsRow}>
        {PREDEFINED_INSTRUCTIONS.map((instruction) => {
          const isSelected = selectedOptions.includes(instruction)
          return (
            <TouchableOpacity
              key={instruction}
              style={[
                styles.instructionChip,
                isSelected && styles.instructionChipActive,
              ]}
              onPress={() => toggleOption(instruction)}
              accessibilityLabel={`${instruction}, ${isSelected ? 'selecionado' : 'não selecionado'}`}
              accessibilityRole="button"
            >
              <Text
                style={[
                  styles.instructionChipText,
                  isSelected && styles.instructionChipTextActive,
                ]}
              >
                {instruction}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>
      <TextInput
        style={[styles.input, styles.instructionCustomInput]}
        value={customText}
        onChangeText={onChangeCustomText}
        placeholder="Instruções adicionais..."
        placeholderTextColor={colors.textMuted}
        maxLength={200}
        multiline
        numberOfLines={2}
        accessibilityLabel="Instruções adicionais"
      />
    </View>
  )
}

// ─── Helpers para parsing de instruções ───────────────────────────────────────

function parseInstructionsToSelections(instructions: string | null): {
  selectedOptions: string[]
  customText: string
} {
  if (!instructions) return { selectedOptions: [], customText: '' }

  const parts = instructions.split('; ')
  const selectedOptions: string[] = []
  const customParts: string[] = []

  for (const part of parts) {
    if (PREDEFINED_INSTRUCTIONS.includes(part)) {
      selectedOptions.push(part)
    } else {
      customParts.push(part)
    }
  }

  return {
    selectedOptions,
    customText: customParts.join('; '),
  }
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function MedicationForm({ initialValues, onSubmit, submitLabel }: Props) {
  const [values, setValues] = useState<MedicationFormValues>(
    parseInitialValues(initialValues)
  )
  const [submitting, setSubmitting] = useState(false)
  // CORREÇÃO: Verificar se initialValues tem schedule e endDate
  const [hasEndDate, setHasEndDate] = useState(
    !!initialValues?.schedule && !!initialValues.schedule.endDate
  )

  // Instruction selector state (parsed from existing instructions when editing)
  const initialInstructions = parseInstructionsToSelections(initialValues?.instructions ?? null)
  const [instructionSelectedOptions, setInstructionSelectedOptions] = useState<string[]>(
    initialInstructions.selectedOptions
  )
  const [instructionCustomText, setInstructionCustomText] = useState(
    initialInstructions.customText
  )

  const { data: categories } = useCategories()

  // Image upload hook - syncs with form state
  const {
    imageUrl,
    uploading,
    pickImage,
    removeImage,
  } = useImageUpload(values.imageUrl)

  // Sync hook imageUrl → form values.imageUrl
  useEffect(() => {
    setValues((v) => {
      if (v.imageUrl !== imageUrl) {
        return { ...v, imageUrl }
      }
      return v
    })
  }, [imageUrl])

  function setSchedule(patch: Partial<Schedule>) {
    setValues((v) => ({ ...v, schedule: { ...v.schedule, ...patch } }))
  }

  function selectScheduleType(type: Schedule['type']) {
    const base: Schedule = {
      type,
      times: values.schedule.times,
      startDate: values.schedule.startDate,
      endDate: values.schedule.endDate,
    }
    if (type === 'WEEKLY') base.daysOfWeek = [1]
    if (type === 'INTERVAL') {
      base.intervalHours = 8
      base.times = []
    }
    setValues((v) => ({ ...v, schedule: base }))
  }

  function toggleDay(day: number) {
    const current = values.schedule.daysOfWeek ?? []
    const next = current.includes(day)
      ? current.filter((d) => d !== day)
      : [...current, day].sort()

    if (next.length === 0) return
    setSchedule({ daysOfWeek: next })
  }

  async function handleSubmit() {
    if (!values.name.trim()) {
      Alert.alert('Campo obrigatório', 'Informe o nome do medicamento.')
      return
    }

    // Dose amount validation
    if (values.doseAmount.trim() && !isValidDoseAmount(values.doseAmount)) {
      Alert.alert('Dose inválida', 'A dose deve ser um número positivo.')
      return
    }

    // Dose unit without amount validation
    if (values.doseUnit.trim() && !values.doseAmount.trim()) {
      Alert.alert('Dose incompleta', 'Informe a quantidade da dose quando a unidade é especificada.')
      return
    }

    if (values.schedule.type !== 'INTERVAL' && values.schedule.times.length === 0) {
      Alert.alert('Horários', 'Adicione pelo menos um horário.')
      return
    }
    if (values.schedule.type === 'WEEKLY' && !values.schedule.daysOfWeek?.length) {
      Alert.alert('Dias da semana', 'Selecione pelo menos um dia.')
      return
    }
    if (!values.schedule.startDate) {
      Alert.alert('Data de início', 'Informe a data de início do tratamento.')
      return
    }

    setSubmitting(true)
    try {
      // Build final instructions string from selections + custom text
      const finalInstructions = buildInstructions(instructionSelectedOptions, instructionCustomText)

      // Convert form values to API payload shape
      const doseAmount = parseDoseAmount(values.doseAmount)
      const submissionValues: MedicationFormValues = {
        ...values,
        instructions: finalInstructions,
        // Clear doseUnit when doseAmount is empty (consumer will send null)
        doseUnit: doseAmount ? values.doseUnit.trim() : '',
        dosageForm: values.dosageForm ?? null,
        color: values.color ?? null,
      }

      await onSubmit(submissionValues)
    } finally {
      setSubmitting(false)
    }
  }

  const schedule = values.schedule

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      {/* ── Dados básicos ── */}
      <Text style={styles.sectionTitle}>Medicamento</Text>

      <Text style={styles.fieldLabel}>Nome *</Text>
      <TextInput
        style={styles.input}
        value={values.name}
        onChangeText={(v) => setValues((x) => ({ ...x, name: v }))}
        placeholder="Ex: Losartana, Metformina..."
        placeholderTextColor={colors.textMuted}
      />

      <DoseInput
        doseAmount={values.doseAmount}
        doseUnit={values.doseUnit}
        onChangeDoseAmount={(v) => setValues((x) => ({ ...x, doseAmount: v }))}
        onChangeDoseUnit={(v) => setValues((x) => ({ ...x, doseUnit: v }))}
      />

      {/* ── Forma farmacêutica ── */}
      <DosageFormSelector
        selected={values.dosageForm}
        onChange={(v) => setValues((x) => ({ ...x, dosageForm: v }))}
      />

      <Text style={styles.fieldLabel}>Observações (opcional)</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={values.description}
        onChangeText={(v) => setValues((x) => ({ ...x, description: v }))}
        placeholder="Ex: Tomar com água, após refeição..."
        placeholderTextColor={colors.textMuted}
        multiline
        numberOfLines={3}
      />

      {/* ── Imagem do medicamento ── */}
      <Text style={styles.fieldLabel}>Foto do medicamento (opcional)</Text>
      <ImageUploader
        imageUrl={imageUrl}
        uploading={uploading}
        onPickImage={pickImage}
        onRemoveImage={removeImage}
      />

      {/* ── Cor do medicamento ── */}
      <ColorPalette
        selectedColor={values.color}
        onSelect={(color) => setValues((x) => ({ ...x, color }))}
      />

      {/* ── Instruções ── */}
      <InstructionSelector
        selectedOptions={instructionSelectedOptions}
        customText={instructionCustomText}
        onChangeSelectedOptions={setInstructionSelectedOptions}
        onChangeCustomText={setInstructionCustomText}
      />

      {/* ── Categoria ── */}
      <Text style={styles.fieldLabel}>Categoria (opcional)</Text>
      {(!categories || categories.length === 0) ? (
        <Text style={styles.fieldHint}>Nenhuma categoria cadastrada</Text>
      ) : (
        <View style={styles.categoryRow}>
          {categories.map((cat) => {
            const isSelected = values.categoryId === cat.id
            return (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryChip,
                  isSelected && { 
                    borderColor: cat.color ?? colors.primary, 
                    backgroundColor: (cat.color ?? colors.primary) + '20' 
                  },
                ]}
                onPress={() =>
                  setValues((x) => ({
                    ...x,
                    categoryId: isSelected ? '' : cat.id,
                  }))
                }
              >
                {cat.color ? (
                  <View style={[styles.categoryDot, { backgroundColor: cat.color }]} />
                ) : null}
                <Text
                  style={[
                    styles.categoryChipText,
                    isSelected && { 
                      color: cat.color ?? colors.primary, 
                      // CORREÇÃO: typography.weights → typography.weight
                      fontWeight: typography.weight.bold 
                    },
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
      )}

      {/* ── Tipo de schedule ── */}
      <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>Frequência</Text>

      <View style={styles.scheduleTypeGrid}>
        {SCHEDULE_TYPES.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            style={[
              styles.scheduleTypeCard,
              schedule.type === opt.value && styles.scheduleTypeCardActive,
            ]}
            onPress={() => selectScheduleType(opt.value)}
          >
            <Text
              style={[
                styles.scheduleTypeLabel,
                schedule.type === opt.value && styles.scheduleTypeLabelActive,
              ]}
            >
              {opt.label}
            </Text>
            <Text
              style={[
                styles.scheduleTypeDesc,
                schedule.type === opt.value && styles.scheduleTypeDescActive,
              ]}
            >
              {opt.description}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ONCE / DAILY */}
      {(schedule.type === 'ONCE' || schedule.type === 'DAILY') && (
        <TimeSelector times={schedule.times} onChange={(t) => setSchedule({ times: t })} />
      )}

      {/* WEEKLY */}
      {schedule.type === 'WEEKLY' && (
        <>
          <Text style={styles.fieldLabel}>Dias da semana</Text>
          <View style={styles.daysRow}>
            {DAY_LABELS.map((label, idx) => {
              const active = schedule.daysOfWeek?.includes(idx) ?? false
              return (
                <TouchableOpacity
                  key={idx}
                  style={[styles.dayBtn, active && styles.dayBtnActive]}
                  onPress={() => toggleDay(idx)}
                >
                  <Text style={[styles.dayBtnText, active && styles.dayBtnTextActive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
          <TimeSelector times={schedule.times} onChange={(t) => setSchedule({ times: t })} />
        </>
      )}

      {/* INTERVAL */}
      {schedule.type === 'INTERVAL' && (
        <>
          <Text style={styles.fieldLabel}>Intervalo entre doses</Text>
          <View style={styles.intervalRow}>
            {INTERVAL_OPTIONS.map((h) => (
              <TouchableOpacity
                key={h}
                style={[
                  styles.intervalBtn,
                  schedule.intervalHours === h && styles.intervalBtnActive,
                ]}
                onPress={() => setSchedule({ intervalHours: h })}
              >
                <Text
                  style={[
                    styles.intervalBtnText,
                    schedule.intervalHours === h && styles.intervalBtnTextActive,
                  ]}
                >
                  {h}h
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.fieldHint}>
            A primeira dose será agendada a partir da data de início.
          </Text>
        </>
      )}

      {/* ── Datas ── */}
      <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>Período</Text>

      <Text style={styles.fieldLabel}>Data de início *</Text>
      <TextInput
        style={styles.input}
        value={schedule.startDate ? format(new Date(schedule.startDate), 'yyyy-MM-dd') : ''}
        onChangeText={(v) => {
          if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
            setSchedule({ startDate: new Date(v + 'T00:00:00').toISOString() })
          }
        }}
        placeholder="AAAA-MM-DD"
        placeholderTextColor={colors.textMuted}
        keyboardType="numbers-and-punctuation"
      />

      <View style={styles.endDateToggleRow}>
        <Text style={styles.fieldLabel}>Definir data de término</Text>
        <Switch
          value={hasEndDate}
          onValueChange={(v) => {
            setHasEndDate(v)
            if (!v) setSchedule({ endDate: undefined })
            else setSchedule({ endDate: addDays(new Date(), 30).toISOString() })
          }}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </View>

      {hasEndDate && (
        <>
          <Text style={styles.fieldLabel}>Data de término</Text>
          <TextInput
            style={styles.input}
            value={schedule.endDate ? format(new Date(schedule.endDate), 'yyyy-MM-dd') : ''}
            onChangeText={(v) => {
              if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
                setSchedule({ endDate: new Date(v + 'T23:59:59').toISOString() })
              }
            }}
            placeholder="AAAA-MM-DD"
            placeholderTextColor={colors.textMuted}
            keyboardType="numbers-and-punctuation"
          />
        </>
      )}

      {/* ── Resumo ── */}
      <View style={styles.summaryBox}>
        <Text style={styles.summaryTitle}>Resumo do agendamento</Text>
        <Text style={styles.summaryText}>{buildSummary(values)}</Text>
      </View>

      {/* ── Submit ── */}
      <TouchableOpacity
        style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color={colors.textInverse} />
        ) : (
          <Text style={styles.submitBtnText}>{submitLabel}</Text>
        )}
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  )
}

// ─── Gera texto de resumo legível ─────────────────────────────────────────────

function buildSummary(values: MedicationFormValues): string {
  const { name, doseAmount, doseUnit, dosageForm, schedule } = values
  if (!name) return 'Preencha os campos acima para ver o resumo.'

  const doseDisplay = doseAmount
    ? `${doseAmount}${doseUnit ? ' ' + doseUnit : ''}`
    : null
  const parts: string[] = [doseDisplay ? `${name} — ${doseDisplay}` : name]

  // Include dosage form label if selected
  if (dosageForm) {
    const formEntry = DOSAGE_FORMS.find((f) => f.value === dosageForm)
    if (formEntry) {
      parts.push(`Forma: ${formEntry.label}`)
    }
  }

  switch (schedule.type) {
    case 'ONCE':
      parts.push(`Dose única às ${schedule.times.join(', ')}`)
      break
    case 'DAILY':
      parts.push(`Todo dia às ${schedule.times.join(', ')}`)
      break
    case 'WEEKLY': {
      const days = (schedule.daysOfWeek ?? [])
        .map((d) => DAY_LABELS[d])
        .join(', ')
      parts.push(`Toda semana: ${days} às ${schedule.times.join(', ')}`)
      break
    }
    case 'INTERVAL':
      parts.push(`A cada ${schedule.intervalHours} horas`)
      break
  }

  const startDateFormatted = schedule.startDate 
    ? format(new Date(schedule.startDate), 'dd/MM/yyyy')
    : 'não definida'
  parts.push(`Início: ${startDateFormatted}`)
  
  if (schedule.endDate) {
    const endDateFormatted = format(new Date(schedule.endDate), 'dd/MM/yyyy')
    parts.push(`Término: ${endDateFormatted}`)
  }

  return parts.join('\n')
}

// ─── Estilos corrigidos ─────────────────────────────────────────────────────

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.md + 4 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: weights.bold,
    color: colors.text,
    marginBottom: radius.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
  },
  fieldLabel: {
    fontSize: sizes.sm + 1,
    fontWeight: weights.semibold,
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: radius.md,
  },
  fieldHint: { 
    fontSize: sizes.sm, 
    color: colors.textMuted, 
    marginTop: 6 
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: radius.sm + 2,
    padding: radius.md,
    fontSize: sizes.base,
    color: colors.text,
  },
  textArea: { 
    minHeight: 80, 
    textAlignVertical: 'top' 
  },

  // Dose input row
  doseRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  doseAmountInput: {
    flex: 2,
  },
  doseUnitInput: {
    flex: 1,
  },

  // Dosage form chips
  dosageFormRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  dosageFormChip: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    backgroundColor: colors.surface,
  },
  dosageFormChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  dosageFormChipText: {
    fontSize: sizes.sm + 1,
    color: colors.textSecondary,
    fontWeight: weights.medium,
  },
  dosageFormChipTextActive: {
    color: colors.primary,
    fontWeight: weights.bold,
  },

  // Color palette
  colorPaletteRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  colorSwatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorSwatchSelected: {
    borderColor: colors.text,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  colorSwatchCheckmark: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: weights.bold,
  },

  // Instruction selector
  instructionChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  instructionChip: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    backgroundColor: colors.surface,
  },
  instructionChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  instructionChipText: {
    fontSize: sizes.sm + 1,
    color: colors.textSecondary,
    fontWeight: weights.medium,
  },
  instructionChipTextActive: {
    color: colors.primary,
    fontWeight: weights.bold,
  },
  instructionCustomInput: {
    marginTop: spacing.sm,
    minHeight: 60,
    textAlignVertical: 'top',
  },

  // Category chips
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    backgroundColor: colors.surface,
    gap: spacing.xs,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryChipText: {
    fontSize: sizes.sm + 1,
    color: colors.textSecondary,
    fontWeight: weights.medium,
  },

  // Schedule type grid
  scheduleTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: spacing.xs,
  },
  scheduleTypeCard: {
    width: '47%',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: radius.sm + 2,
    padding: radius.md,
    backgroundColor: colors.surface,
  },
  scheduleTypeCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  scheduleTypeLabel: {
    fontSize: sizes.md,
    fontWeight: weights.bold,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  scheduleTypeLabelActive: { 
    color: colors.primary 
  },
  scheduleTypeDesc: { 
    fontSize: sizes.xs, 
    color: colors.textMuted 
  },
  scheduleTypeDescActive: { 
    color: colors.info 
  },

  // Days of week
  daysRow: { 
    flexDirection: 'row', 
    gap: 6, 
    flexWrap: 'wrap' 
  },
  dayBtn: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  dayBtnActive: { 
    borderColor: colors.primary, 
    backgroundColor: colors.primary 
  },
  dayBtnText: { 
    fontSize: sizes.sm, 
    fontWeight: weights.semibold, 
    color: colors.textSecondary 
  },
  dayBtnTextActive: { 
    color: colors.textInverse 
  },

  // Interval
  intervalRow: { 
    flexDirection: 'row', 
    gap: spacing.sm, 
    flexWrap: 'wrap' 
  },
  intervalBtn: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    backgroundColor: colors.surface,
  },
  intervalBtnActive: { 
    borderColor: colors.primary, 
    backgroundColor: colors.primary 
  },
  intervalBtnText: { 
    fontSize: sizes.md, 
    fontWeight: weights.semibold, 
    color: colors.textSecondary 
  },
  intervalBtnTextActive: { 
    color: colors.textInverse 
  },

  // Time selector
  timesRow: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    gap: spacing.sm, 
    marginBottom: spacing.sm 
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  timeBadgeText: { 
    fontSize: sizes.md, 
    fontWeight: weights.bold, 
    color: colors.primaryDark 
  },
  timeBadgeRemove: { 
    fontSize: sizes.xs, 
    color: colors.info 
  },
  timeInputRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: spacing.sm 
  },
  timeInput: { 
    width: 56, 
    textAlign: 'center' 
  },
  timeSeparator: { 
    fontSize: 20, 
    fontWeight: weights.bold, 
    color: colors.textSecondary 
  },
  addTimeBtn: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  addTimeBtnText: { 
    fontSize: sizes.sm + 1, 
    fontWeight: weights.semibold, 
    color: colors.primary 
  },

  // End date toggle
  endDateToggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: radius.md,
  },

  // Summary
  summaryBox: {
    marginTop: spacing.lg,
    backgroundColor: colors.successLight,
    borderRadius: radius.sm + 2,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
  },
  summaryTitle: { 
    fontSize: sizes.sm, 
    fontWeight: weights.bold, 
    color: '#065F46', 
    marginBottom: 6 
  },
  summaryText: { 
    fontSize: sizes.sm + 1, 
    color: '#047857', 
    lineHeight: 20 
  },

  // Submit
  submitBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  submitBtnDisabled: { 
    opacity: 0.6 
  },
  submitBtnText: { 
    color: colors.textInverse, 
    fontSize: sizes.lg, 
    fontWeight: weights.bold 
  },

  // Image uploader
  imageUploadArea: {
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderRadius: radius.sm + 2,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    minHeight: 120,
    marginTop: spacing.xs,
  },
  imageUploadIcon: {
    fontSize: 32,
    marginBottom: spacing.xs,
  },
  imageUploadText: {
    fontSize: sizes.sm + 1,
    color: colors.textMuted,
    fontWeight: weights.medium,
  },
  imagePreviewContainer: {
    position: 'relative',
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
  },
  imageThumbnail: {
    width: 120,
    height: 120,
    borderRadius: radius.sm + 2,
    backgroundColor: colors.surface,
  },
  imageRemoveBtn: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageRemoveBtnText: {
    color: '#FFFFFF',
    fontSize: sizes.sm,
    fontWeight: weights.bold,
  },
})