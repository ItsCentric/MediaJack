<script lang="ts">
    import { X } from "@lucide/svelte";
    import { defaults, superForm } from "sveltekit-superforms";
    import { zod4, zod4Client } from "sveltekit-superforms/adapters";
    import {
        builtInStatuses,
        formatOwnership,
        mediaLabel,
        mediaTypes,
        type MediaType,
        type Ownership,
    } from "@mediajack/core";
    import {
        defaultStatus,
        initialForm,
        nextItemForm,
        toNewItem,
        visibleSections,
    } from "#lib/add-item";
    import { Button } from "#lib/components/ui/button";
    import * as Dialog from "#lib/components/ui/dialog";
    import { Input } from "#lib/components/ui/input";
    import * as Select from "#lib/components/ui/select";
    import { addDialog, addLibraryItem, lists, notify } from "#lib/media-state";
    import type { Entry } from "#lib/media-state";
    import { addItemSchema } from "#lib/schemas";
    import Eyebrow from "#lib/components/Eyebrow.svelte";
    import InlineAlert from "#lib/components/InlineAlert.svelte";
    import { fieldControl, fieldSelect, ghostIconButton } from "#lib/styles";
    import { cn } from "#lib/utils";

    const ownershipOptions: Ownership[] = [
        "owned",
        "used_to_own",
        "borrowed",
        "rented",
        "subscription",
        "not_owned",
    ];
    const locationLabels = { home: "At home", theatre: "In theatre" } as const;

    let lastEntry: Entry | null = null;
    let addAnother = false;
    let showMore = false;

    const { form, errors, message, submitting, enhance, reset } = superForm(
        defaults(zod4(addItemSchema)),
        {
            SPA: true,
            validators: zod4Client(addItemSchema),
            resetForm: false,
            taintedMessage: null,
            onSubmit({ submitter }) {
                addAnother = submitter?.getAttribute("value") === "another";
            },
            async onUpdate({ form: result }) {
                if (!result.valid) return;
                const data = result.data;
                const source = $addDialog;
                try {
                    await addLibraryItem(toNewItem(data, source));
                } catch (reason) {
                    result.message =
                        reason instanceof Error
                            ? reason.message
                            : "Unable to save this item.";
                    return;
                }
                if (addAnother) {
                    result.data = nextItemForm(data);
                    return;
                }
                addDialog.set(null);
                console.log("Added item", data);
                notify(`${data.title} added to your library`);
            },
        },
    );
    $: isVisible = visibleSections($form.mediaType, $form.statusBase);

    $: if ($addDialog && $addDialog !== lastEntry) openWith($addDialog);
    $: statusChoices = builtInStatuses[$form.mediaType];

    function openWith(entry: Entry): void {
        lastEntry = entry;
        const data = initialForm(entry);
        reset({ data, newState: data });
        showMore = false;
    }

    function updateMediaType(value: MediaType): void {
        const status = defaultStatus(value);
        $form.mediaType = value;
        $form.statusName = status.name;
        $form.statusBase = status.base;
    }

    // Title row: title, media type, year.
    const titleInput = cn(
        fieldControl,
        "text-[16px] font-semibold placeholder:text-[#918ab8] md:text-[16px] md:leading-[calc(1.25/0.875)]",
    );
    const titleSelect = cn(fieldControl, fieldSelect);
    // Labelled fields below the status choices.
    const fieldLabel =
        "grid min-w-0 gap-[7px] text-[12px] font-semibold text-muted-foreground max-tablet:text-[10px]";
    const fieldSize =
        "text-[14px] font-normal max-tablet:min-h-9 max-tablet:px-[7px] max-tablet:text-[12px]";
    const fieldInput = cn(
        fieldControl,
        fieldSize,
        "placeholder:text-[#918ab8]",
    );
    const fieldSelectTrigger = cn(fieldControl, fieldSelect, fieldSize);
    const fieldPair = "grid grid-cols-[1fr_1fr] gap-3 max-tablet:gap-[7px]";
    const footerButton =
        "max-tablet:min-h-[42px] max-tablet:flex-1 max-tablet:px-[9px] max-tablet:text-[12px]";
</script>

<Dialog.Root
    open={$addDialog !== null}
    onOpenChange={(open) => {
        if (!open) addDialog.set(null);
    }}
>
    <Dialog.Content
        class="flex max-h-[min(850px,calc(100vh-56px))] w-[min(100%,1050px)] flex-col gap-0 overflow-hidden rounded-[20px] border border-[#53469f] bg-[#1e1a42] p-0 text-[length:inherit] leading-[inherit] [box-shadow:0_30px_90px_rgba(0,0,0,0.42)] sm:max-w-[1050px] max-tablet:max-h-[94vh] max-tablet:rounded-[19px_19px_0_0]"
        showCloseButton={false}
    >
        <header
            class="flex items-center justify-between px-[23px] pt-[19px] pb-[15px] max-tablet:px-4 max-tablet:py-[14px]"
        >
            <div>
                <Eyebrow class="mb-1">Make it yours</Eyebrow>
                <Dialog.Title
                    class="font-display text-[25px] leading-[inherit] tracking-[-0.4px] [font-weight:inherit] max-tablet:text-[21px]"
                    >{#snippet child({ props })}<h2 {...props}>
                            Add to library
                        </h2>{/snippet}</Dialog.Title
                >
            </div>
            <Dialog.Close class={ghostIconButton} aria-label="Close dialog"
                ><X size={20} /></Dialog.Close
            >
        </header>
        <!-- display: contents: the form only scopes submission; modal layout passes through it. -->
        <form class="contents" method="POST" use:enhance>
            <div
                class="grid grid-cols-[195px_minmax(0,1fr)] gap-[23px] overflow-y-auto px-[23px] pb-[22px] max-tablet:grid-cols-[76px_minmax(0,1fr)] max-tablet:gap-3 max-tablet:px-[15px] max-tablet:pb-[15px]"
            >
                <div
                    class="sticky top-0 aspect-[0.7] w-full overflow-hidden rounded-[16px] border border-[rgba(203,189,255,0.42)] before:absolute before:inset-2 before:z-[-1] before:rounded-[12px] before:border before:border-[rgba(255,255,255,0.23)] before:content-[''] max-tablet:top-1 max-tablet:rounded-[10px]"
                >
                    <span
                        class="absolute top-1/2 left-1/2 -translate-1/2 font-display text-[90px] leading-none font-bold text-[rgba(255,255,255,0.25)] max-tablet:text-[40px]"
                        >{$form.title.trim().charAt(0).toUpperCase() ||
                            "J"}</span
                    >
                </div>
                <div class="min-w-0">
                    <div class="grid gap-[13px]">
                        <div
                            class="grid grid-cols-[minmax(0,1fr)_120px_91px] gap-2 max-tablet:grid-cols-[minmax(0,1fr)_92px]"
                        >
                            <label class="w-full min-w-0"
                                ><span class="sr-only">Title</span><Input
                                    name="title"
                                    bind:value={$form.title}
                                    class={titleInput}
                                    placeholder="Title"
                                    maxlength={160}
                                    aria-invalid={$errors.title
                                        ? "true"
                                        : undefined}
                                /></label
                            >
                            <Select.Root
                                type="single"
                                name="mediaType"
                                value={$form.mediaType}
                                onValueChange={(value) =>
                                    updateMediaType(value as MediaType)}
                            >
                                <Select.Trigger
                                    class={titleSelect}
                                    aria-label="Media type"
                                    >{mediaLabel(
                                        $form.mediaType,
                                    )}</Select.Trigger
                                >
                                <Select.Content>
                                    {#each mediaTypes as media}<Select.Item
                                            value={media.id}
                                            label={mediaLabel(media.id)}
                                        />{/each}
                                </Select.Content>
                            </Select.Root>
                            <label class="w-full min-w-0 max-tablet:hidden"
                                ><span class="sr-only">Release year</span><Input
                                    name="year"
                                    type="number"
                                    bind:value={$form.year}
                                    class={titleInput}
                                    min="1800"
                                    max="2200"
                                    placeholder="Year"
                                    aria-invalid={$errors.year
                                        ? "true"
                                        : undefined}
                                /></label
                            >
                        </div>
                        <span
                            class="mt-[5px] text-[13px] font-semibold text-muted-foreground"
                            >Status</span
                        >
                        <div
                            class="flex flex-wrap gap-[7px] max-tablet:gap-[5px]"
                        >
                            {#each statusChoices as status}
                                <button
                                    type="button"
                                    class={cn(
                                        "min-h-[35px] cursor-pointer rounded-full border border-[#4a408c] bg-transparent px-3 text-[12px] text-muted-foreground transition-all duration-120 ease-[ease] hover:border-[#a190f0] max-tablet:min-h-[31px] max-tablet:px-2 max-tablet:text-[10px]",
                                        $form.statusName === status.name &&
                                            "border-pink bg-pink font-bold text-[#190d22] hover:border-pink",
                                    )}
                                    onclick={() => {
                                        $form.statusName = status.name;
                                        $form.statusBase = status.base;
                                    }}>{status.name}</button
                                >
                            {/each}
                        </div>
                        {#if isVisible.startedOn}
                            <label class={fieldLabel}
                                ><span>Start date</span><Input
                                    name="startedOn"
                                    type="date"
                                    bind:value={$form.startedOn}
                                    class={fieldInput}
                                /></label
                            >
                        {/if}
                        {#if isVisible.progress}
                            <div class={fieldPair}>
                                <label class={fieldLabel}
                                    ><span>Progress</span>
                                    <div
                                        class="flex items-center gap-[7px] max-tablet:gap-1"
                                    >
                                        <Input
                                            name="progress"
                                            type="number"
                                            bind:value={$form.progress}
                                            class={cn(
                                                fieldInput,
                                                "w-[67px] max-tablet:w-[49px]",
                                            )}
                                            min="0"
                                            max={$form.total}
                                        /><span class="text-[11px]">of</span
                                        ><Input
                                            name="total"
                                            type="number"
                                            bind:value={$form.total}
                                            class={cn(
                                                fieldInput,
                                                "w-[67px] max-tablet:w-[49px]",
                                            )}
                                            min="1"
                                            placeholder="episodes"
                                        />
                                    </div></label
                                >
                            </div>
                        {/if}
                        {#if isVisible.platform}
                            <label class={fieldLabel}
                                ><span>Platform</span><Input
                                    name="platform"
                                    bind:value={$form.platform}
                                    class={fieldInput}
                                    placeholder="PC, Switch, PS5…"
                                /></label
                            >
                        {/if}
                        {#if isVisible.location}
                            <div class={fieldLabel}>
                                <span id="location-label">Watched where</span>
                                <Select.Root
                                    type="single"
                                    name="location"
                                    bind:value={$form.location}
                                >
                                    <Select.Trigger
                                        class={fieldSelectTrigger}
                                        aria-labelledby="location-label"
                                        >{locationLabels[
                                            $form.location
                                        ]}</Select.Trigger
                                    >
                                    <Select.Content>
                                        {#each Object.entries(locationLabels) as [value, label]}<Select.Item
                                                {value}
                                                {label}
                                            />{/each}
                                    </Select.Content>
                                </Select.Root>
                            </div>
                        {/if}
                        {#if isVisible.ownership}
                            <div class={fieldPair}>
                                <div class={fieldLabel}>
                                    <span id="ownership-label">Ownership</span>
                                    <Select.Root
                                        type="single"
                                        name="ownership"
                                        bind:value={$form.ownership}
                                    >
                                        <Select.Trigger
                                            class={fieldSelectTrigger}
                                            aria-labelledby="ownership-label"
                                            >{formatOwnership(
                                                $form.ownership,
                                            )}</Select.Trigger
                                        >
                                        <Select.Content>
                                            {#each ownershipOptions as value}<Select.Item
                                                    {value}
                                                    label={formatOwnership(
                                                        value,
                                                    )}
                                                />{/each}
                                        </Select.Content>
                                    </Select.Root>
                                </div>
                                <label class={fieldLabel}
                                    ><span
                                        >{$form.mediaType === "game"
                                            ? "Store or launcher"
                                            : "Service or store"}</span
                                    ><Input
                                        name="store"
                                        bind:value={$form.store}
                                        class={fieldInput}
                                        placeholder={$form.mediaType === "game"
                                            ? "Steam, GOG…"
                                            : "Netflix, Blu-ray…"}
                                    /></label
                                >
                            </div>
                            <p class="text-[11px] text-quiet">
                                Ownership and service are remembered with each
                                copy.
                            </p>
                        {/if}
                        <button
                            class="w-fit cursor-pointer bg-transparent p-0 text-[13px] text-foreground underline underline-offset-3"
                            type="button"
                            onclick={() => (showMore = !showMore)}
                            >{showMore ? "Less details" : "More details"}:
                            notes, tags, lists</button
                        >
                        {#if showMore}<div
                                class="rounded-[12px] border border-[#433889] bg-[#1e1a42] p-[11px] text-[11px] leading-[1.5] text-muted-foreground"
                            >
                                <p>
                                    Notes, tags and custom fields are part of
                                    the schema and will be added to the next
                                    editing pass.
                                </p>
                                {#if $lists.length}<div
                                        class="mt-[9px] flex flex-wrap gap-1.5"
                                    >
                                        {#each $lists as list}<span
                                                class="rounded-full border border-line px-2 py-1"
                                                >{list.name}</span
                                            >{/each}
                                    </div>{/if}
                            </div>{/if}
                        {#each [...($errors.title ?? []), ...($errors.year ?? []), ...($errors.progress ?? []), ...($errors.total ?? [])] as fieldError}<InlineAlert
                                >{fieldError}</InlineAlert
                            >{/each}
                        {#if $message}<InlineAlert>{$message}</InlineAlert>{/if}
                    </div>
                </div>
            </div>
            <footer
                class="flex flex-row-reverse justify-start gap-2.5 border-t border-[#49408f] bg-[#1b173b] px-[23px] py-[14px] max-tablet:px-[14px] max-tablet:pt-2.5 max-tablet:pb-[calc(10px+env(safe-area-inset-bottom))]"
            >
                <!-- Primary first in DOM so Enter submits with it; row-reverse keeps the visual order. -->
                <Button
                    class={footerButton}
                    type="submit"
                    name="intent"
                    value="close"
                    disabled={$submitting}
                    >{$submitting ? "Saving…" : "Add to library"}</Button
                >
                <Button
                    class={footerButton}
                    type="submit"
                    name="intent"
                    value="another"
                    variant="outline"
                    disabled={$submitting}>Add and add another</Button
                >
            </footer>
        </form>
    </Dialog.Content>
</Dialog.Root>
