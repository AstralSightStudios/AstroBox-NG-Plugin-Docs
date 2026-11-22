use std::cell::RefCell;

use aeris_ui::{
    device::{
        anim, assets,
        card_menu::CardMenu,
        cards::{self, Choice, JumpCardOptions},
        checkbox::{self, Checkbox},
        confirm_slider::{self, Slider, SliderDialog},
        countdown_card::{self, CardActions, CardState, CountdownCard},
        header::{HeaderBar, HeaderOptions, HeaderStyle},
        keyboard::{Keyboard, Labels},
        lv::{self, Font, Obj},
        option_grid::{self, OptionItem, OptionTitle},
        page::{self, ButtonOptions, ButtonStyle},
        page_indicator::{self, Indicator},
        progress_bar::{ProgressBar, ProgressBarOptions},
        rolling_number::RollingNumber,
        stepped_slider::SteppedSlider,
    },
    font::DetailLayout,
    geometry::{DisplayProfile, Rect, Viewport},
    lvx_event_add, lvx_event_get_user_data, lvx_label_set_text, lvx_object_coords,
    lvx_object_scroll_to_x, lvx_object_set_size, lvx_timer_create, lvx_timer_delete,
    progress_ring::STEPS,
    theme::{self, ButtonTheme, Color, Rgb},
};

use super::{noop, setting};

const NULL: Obj = std::ptr::null_mut();
const COMPACT_TIMER_SAMPLES: [&[u8; 4]; 2] = [b"2:30", b"2:29"];
const TIMER_SAMPLES: [&[u8; 8]; 2] = [b"00:02:30", b"00:02:29"];

#[derive(Default)]
struct Demo {
    choices: Vec<Choice>,
    checkboxes: Vec<Checkbox>,
    slider: Option<Slider>,
    slider_dialog: Option<SliderDialog>,
    stepped: Option<SteppedSlider>,
    progress: Option<ProgressBar>,
    rolling: Option<(RollingNumber, [&'static [u8]; 2])>,
    keyboard: Option<Keyboard<32>>,
    countdown: Option<CountdownCard>,
    countdown_ticker: Option<Obj>,
    remaining: u32,
    menu: Option<(CardMenu, Obj)>,
    feedback: Option<Obj>,
    pager: Option<(Obj, i32, Indicator<3>)>,
    ticker: Option<Obj>,
    step: u32,
    value: u32,
}

thread_local! {
    static DEMO: RefCell<Demo> = RefCell::new(Demo::default());
}

pub fn apply_theme(variant: &str, settings: &[&str]) {
    let mut colors = std::array::from_fn(|index| {
        settings
            .get(index)
            .and_then(|value| Rgb::parse(value.as_bytes()))
    });
    let accent = &mut colors[Color::Accent as usize];
    *accent = accent.or(Rgb::parse(b"#0091FF"));
    theme::apply(
        if variant == "flat" {
            ButtonTheme::Normal
        } else {
            ButtonTheme::Glass
        },
        colors,
    );
}

pub(super) fn component_area(viewport: Viewport) -> Rect {
    let safe = viewport.content();
    if viewport == DisplayProfile::BAND_11.viewport {
        // Cropped scenes keep the available width without reserving space for the screen ends.
        Rect::new(safe.x, 0, safe.w, viewport.bounds().h)
    } else {
        safe
    }
}

pub fn mount(root: Obj, viewport: Viewport, component: &str, settings: &[&str]) -> Option<i32> {
    let screen = viewport.bounds();
    let safe = component_area(viewport);
    let is_band_11 = viewport == DisplayProfile::BAND_11.viewport;
    let card_column = if is_band_11 {
        Rect::new(0, safe.y, screen.w, safe.h)
    } else {
        safe
    };
    let content = safe.horizontal_inset(4)?;
    let row = |y, h| Rect::new(content.x, safe.y + y, content.w, h);
    unsafe {
        match component {
            "page" | "scroll" => page_demo(root, viewport, component == "scroll"),
            "pager" => pager(root, viewport),
            "theme" => theme_demo(root, content),
            "stepper" if is_band_11 => switcher_demo(root, 8),
            "countdown-card" if is_band_11 => countdown_demo(root, 8, screen.w),
            "keyboard" | "menu" => {
                let height = fixed_widget(root, viewport.content(), component)?;
                Some(if is_band_11 { screen.h } else { height })
            }
            "stepper" | "countdown-card" => fixed_widget(root, safe, component),
            "switch" | "radio" | "choice-list" => {
                let labels: &[(&str, &str)] = match component {
                    "switch" => &[("Vibration", "Tap to toggle")],
                    "radio" => &[("Reminder", "Tap to select")],
                    _ => &[
                        ("Soft", "One pulse"),
                        ("Standard", "Two pulses"),
                        ("Strong", "Three pulses"),
                    ],
                };
                let options = cards::CardOptions::default();
                let width = card_column.w - 8;
                let height =
                    |title, subtitle| cards::choice_height(width, title, subtitle, options);
                let total_height = 8 + labels
                    .iter()
                    .map(|&(title, subtitle)| height(title, subtitle) + 8)
                    .sum::<i32>();
                let (parent, bounds) = rows_parent(root, card_column, total_height)?;
                let mut y = bounds.y + 8;
                for (index, &(title, subtitle)) in labels.iter().enumerate() {
                    let row_height = height(title, subtitle);
                    let card = lv::card_in(parent, Rect::new(bounds.x + 4, y, width, row_height));
                    if card.is_null() {
                        return None;
                    }
                    let choice = if component == "switch" {
                        Choice::toggle_in(card, width, title, subtitle, false, options)
                    } else {
                        Choice::single_choice_in(
                            card,
                            width,
                            title,
                            subtitle,
                            labels.len() > 1 && index == 0,
                            options,
                        )
                    };
                    DEMO.with_borrow_mut(|demo| demo.choices.push(choice));
                    lv::bind(
                        card,
                        if labels.len() == 1 {
                            toggle_choice
                        } else {
                            select_choice
                        },
                        index,
                    );
                    y += row_height + 8;
                }
                Some(safe.y + total_height)
            }
            "checkbox" => {
                let title = "Reminder";
                let subtitle = "Tap to change";
                let options = cards::CardOptions::default();
                let width = card_column.w - 8;
                let height = if is_band_11 {
                    cards::choice_height(width, title, subtitle, options)
                } else {
                    checkbox::HEIGHT
                };
                let total_height = 8 + 3 * (height + 8);
                let (parent, bounds) = rows_parent(root, card_column, total_height)?;
                for (index, state) in [
                    checkbox::State::Unchecked,
                    checkbox::State::Mixed,
                    checkbox::State::Checked,
                ]
                .into_iter()
                .enumerate()
                {
                    let area = Rect::new(
                        bounds.x + 4,
                        bounds.y + 8 + index as i32 * (height + 8),
                        width,
                        height,
                    );
                    let checkbox = Checkbox::create_with_options(
                        parent, area, title, subtitle, state, options,
                    )?;
                    lv::bind(checkbox.root(), toggle_checkbox, index);
                    DEMO.with_borrow_mut(|demo| demo.checkboxes.push(checkbox));
                }
                Some(safe.y + total_height)
            }
            "stepped-slider" => {
                let count = setting(settings, 0, 3u8).clamp(1, 10);
                let area = Rect::new(safe.x, safe.y + 8, safe.w, 98);
                let slider =
                    SteppedSlider::create_in(root, area, count, count.min(2), stepped_input)?;
                DEMO.with_borrow_mut(|demo| demo.stepped = Some(slider));
                Some(safe.y + 114)
            }
            "progress-bar" => {
                let step = setting(settings, 0, 64u32).clamp(1, STEPS);
                let color = settings
                    .get(1)
                    .and_then(|value| u32::from_str_radix(value, 16).ok());
                let mut progress = ProgressBar::new_with_options(
                    root,
                    row(14, 12),
                    0x303030,
                    color.unwrap_or_else(|| Color::Accent.resolve()),
                    ProgressBarOptions {
                        show_background: true,
                        background_opacity: 255,
                    },
                )?;
                progress.set(step);
                DEMO.with_borrow_mut(|demo| {
                    demo.step = step;
                    demo.value = step;
                    demo.progress = Some(progress);
                });
                button(root, row(44, 0), "Advance\0", advance_progress);
                Some(safe.y + 44 + ButtonStyle::Primary.height_in(viewport) + 8)
            }
            "rolling-time" => {
                let font = setting(settings, 0, 48i32).clamp(16, 72);
                let area = row(8, 96);
                let samples: [&[u8]; 2] = if DetailLayout::tabular(TIMER_SAMPLES[0], font)
                    .is_some_and(|(_, width)| width <= area.w)
                {
                    TIMER_SAMPLES.map(|text| text.as_slice())
                } else {
                    COMPACT_TIMER_SAMPLES.map(|text| text.as_slice())
                };
                let rolling = RollingNumber::new(root, area, samples[0], font)?;
                DEMO.with_borrow_mut(|demo| demo.rolling = Some((rolling, samples)));
                button(root, row(112, 0), "Animate\0", advance_time);
                Some(safe.y + 112 + ButtonStyle::Primary.height_in(viewport) + 8)
            }
            "option-grid" => {
                let safe = viewport.content();
                let body = page::scroll_in(root, safe);
                if body.is_null() {
                    return None;
                }
                let feedback = lv::label(
                    body,
                    b"Choose a duration\0",
                    0,
                    8,
                    safe.w,
                    32,
                    Color::PrimaryText.resolve(),
                    Font::Small24,
                );
                DEMO.with_borrow_mut(|demo| demo.feedback = Some(feedback));
                let items = [5, 10, 15, 30].map(|value| OptionItem {
                    title: OptionTitle::Number(value),
                    subtitle: c"Minutes",
                    data: value as usize,
                });
                option_grid::grid_in(
                    body,
                    Rect::new(0, 48, safe.w, safe.h - 48),
                    items,
                    select_option,
                );
                Some(screen.h)
            }
            "confirm-slider" if is_band_11 => {
                let safe = viewport.content();
                let mut dialog = SliderDialog::new(root, slide)?;
                let height = ButtonStyle::Primary.height_in(viewport);
                button(
                    root,
                    Rect::new(safe.x, safe.center_y() - height / 2, safe.w, height),
                    "Open slider",
                    open_slider,
                );
                dialog.show();
                DEMO.with_borrow_mut(|demo| demo.slider_dialog = Some(dialog));
                Some(screen.h)
            }
            "confirm-slider" => {
                let slider = Slider::create(
                    root,
                    row(8, 88),
                    assets::STOP_FORE,
                    |parent, area| {
                        confirm_slider::caption_label(parent, area, b"Slide\0", assets::ICON_BACK)
                    },
                    slide,
                )?;
                DEMO.with_borrow_mut(|demo| demo.slider = Some(slider));
                button(root, row(112, 0), "Reset\0", reset_slide);
                Some(safe.y + 112 + ButtonStyle::Primary.height_in(viewport) + 8)
            }
            _ => None,
        }
    }
}

unsafe fn rows_parent(root: Obj, safe: Rect, height: i32) -> Option<(Obj, Rect)> {
    if height <= safe.h {
        return Some((root, safe));
    }
    let body = unsafe { page::scroll_in(root, safe) };
    (!body.is_null()).then_some((body, Rect::new(0, 0, safe.w, safe.h)))
}

unsafe fn page_demo(root: Obj, viewport: Viewport, scrollable: bool) -> Option<i32> {
    let bounds = viewport.vertical_content();
    let body = unsafe { page::scroll_in(root, bounds) };
    if body.is_null() {
        return None;
    }
    let header = unsafe {
        HeaderBar::new_for_viewport(
            root,
            viewport,
            if scrollable { "Scroll" } else { "Page" },
            Some(body),
            HeaderOptions {
                style: HeaderStyle::Navigation,
                on_left: Some(noop),
                ..Default::default()
            },
        )
    }?;
    page::scroll_bars(body, Some(&header), None);
    let width = bounds.w - 8;
    let options = JumpCardOptions::default();
    if scrollable {
        let mut y = 8;
        for title in ["One", "Two", "Three", "Four", "Five", "Six"] {
            let height = cards::jump_card_height(width, title, "Drag to scroll", options);
            let area = Rect::new(4, y, width, height);
            unsafe { cards::jump_card_in(body, area, title, "Drag to scroll", options) };
            y += height + 8;
        }
    } else {
        let screen = viewport.bounds();
        let resolution = format!("{} × {}", screen.w, screen.h);
        let height = cards::jump_card_height(width, "Screen", &resolution, options);
        let button_y = height + 22;
        let button_height = ButtonStyle::Primary.height_in(viewport);
        unsafe {
            cards::jump_card_in(
                body,
                Rect::new(4, 8, width, height),
                "Screen",
                &resolution,
                options,
            );
            button(
                body,
                Rect::new(4, button_y, width, 0),
                "Update page\0",
                update_page,
            );
            let feedback = lv::label(
                body,
                b"\0",
                0,
                button_y + button_height + 14,
                bounds.w,
                32,
                Color::PrimaryText.resolve(),
                Font::Small24,
            );
            DEMO.with_borrow_mut(|demo| demo.feedback = Some(feedback));
        }
    }
    Some(viewport.bounds().h)
}

unsafe fn pager(root: Obj, viewport: Viewport) -> Option<i32> {
    let screen = viewport.bounds();
    let safe = viewport.content();
    let pager = unsafe { lv::pager(root, screen.w, screen.h) };
    if pager.is_null() {
        return None;
    }
    for (index, title) in ["Page one", "Page two", "Page three"]
        .into_iter()
        .enumerate()
    {
        let page = unsafe { lv::page(pager, index as i32 * screen.w, screen.w, screen.h) };
        if page.is_null() {
            return None;
        }
        let options = JumpCardOptions::default();
        let width = safe.w - 8;
        let height = cards::jump_card_height(width, title, "Swipe horizontally", options);
        unsafe {
            cards::jump_card_in(
                page,
                Rect::new(safe.x + 4, safe.center_y() - height / 2, width, height),
                title,
                "Swipe horizontally",
                options,
            )
        };
    }
    let mut indicator = unsafe { Indicator::new_for_viewport(root, viewport, select_page) };
    indicator.paint(0);
    DEMO.with_borrow_mut(|demo| demo.pager = Some((pager, screen.w, indicator)));
    for code in [11, 12] {
        unsafe { lvx_event_add(pager, sync_page, code, NULL) };
    }
    Some(screen.h)
}

unsafe fn theme_demo(root: Obj, content: Rect) -> Option<i32> {
    unsafe {
        cards::jump_card_in(
            root,
            Rect::new(content.x, content.y + 12, content.w, 98),
            "Display",
            "Theme preview",
            Default::default(),
        );
        button(
            root,
            Rect::new(content.x, content.y + 128, content.w, 0),
            "Continue\0",
            noop,
        );
        let mut progress = ProgressBar::new_with_options(
            root,
            Rect::new(content.x, content.y + 224, content.w, 12),
            0x303030,
            Color::Accent.resolve(),
            ProgressBarOptions {
                show_background: true,
                background_opacity: 255,
            },
        )?;
        progress.set(160);
    }
    Some(content.y + 252)
}

unsafe fn button(root: Obj, area: Rect, label: &str, callback: extern "C" fn(Obj)) {
    let style = ButtonStyle::Primary;
    let height = style.height_in(aeris_ui::device::display_profile().viewport);
    unsafe {
        page::button_with_options(
            root,
            Rect::new(area.x, area.y, area.w, height),
            label,
            callback,
            0,
            ButtonOptions {
                style,
                dimmed: false,
            },
        );
    }
}

fn start_ticker(demo: &mut Demo) {
    if demo.ticker.is_none() {
        let timer = unsafe { lvx_timer_create(tick, 16, NULL) };
        if !timer.is_null() {
            demo.ticker = Some(timer);
        }
    }
}

extern "C" fn tick(timer: Obj) {
    DEMO.with_borrow_mut(|demo| {
        let now = anim::now_ms();
        let mut moving = false;
        for choice in &mut demo.choices {
            moving |= choice.draw(now);
        }
        for checkbox in &mut demo.checkboxes {
            moving |= checkbox.draw(now);
        }
        moving |= demo.stepped.as_mut().is_some_and(|slider| slider.draw(now));
        moving |= demo.countdown.as_mut().is_some_and(|card| card.draw(now));
        moving |= demo
            .rolling
            .as_mut()
            .is_some_and(|(time, _)| time.draw(now));
        if !moving {
            unsafe { lvx_timer_delete(timer) };
            demo.ticker = None;
        }
    });
}

extern "C" fn toggle_choice(_: Obj) {
    DEMO.with_borrow_mut(|demo| {
        demo.value ^= 1;
        demo.choices[0].animate_to(demo.value != 0);
        start_ticker(demo);
    });
}

extern "C" fn select_choice(event: Obj) {
    let selected = unsafe { lvx_event_get_user_data(event) };
    DEMO.with_borrow_mut(|demo| {
        for (index, choice) in demo.choices.iter_mut().enumerate() {
            choice.animate_to(index == selected);
        }
        start_ticker(demo);
    });
}

extern "C" fn toggle_checkbox(event: Obj) {
    let index = unsafe { lvx_event_get_user_data(event) };
    DEMO.with_borrow_mut(|demo| {
        demo.checkboxes[index].animate_cycle(anim::now_ms());
        start_ticker(demo);
    });
}

extern "C" fn stepped_input(event: Obj) {
    DEMO.with_borrow_mut(|demo| {
        if demo
            .stepped
            .as_mut()
            .and_then(|slider| slider.handle_event(event))
            .is_some()
        {
            start_ticker(demo);
        }
    });
}

extern "C" fn advance_progress(_: Obj) {
    DEMO.with_borrow_mut(|demo| {
        demo.value = if demo.value == STEPS {
            0
        } else {
            (demo.value + demo.step).min(STEPS)
        };
        if let Some(progress) = demo.progress.as_mut() {
            progress.set(demo.value);
        }
    });
}

extern "C" fn advance_time(_: Obj) {
    DEMO.with_borrow_mut(|demo| {
        demo.value ^= 1;
        if let Some((time, samples)) = demo.rolling.as_mut() {
            time.set(samples[demo.value as usize], anim::now_ms(), true);
            start_ticker(demo);
        }
    });
}

extern "C" fn select_option(event: Obj) {
    let value = unsafe { lvx_event_get_user_data(event) };
    let text = format!("{value} min selected\0");
    DEMO.with_borrow(|demo| {
        if let Some(label) = demo.feedback {
            unsafe { lvx_label_set_text(label, text.as_ptr()) };
        }
    });
}

extern "C" fn update_page(_: Obj) {
    DEMO.with_borrow(|demo| {
        if let Some(label) = demo.feedback {
            unsafe { lvx_label_set_text(label, b"Page updated\0".as_ptr()) };
        }
    });
}

extern "C" fn open_slider(_: Obj) {
    DEMO.with_borrow_mut(|demo| {
        if let Some(dialog) = demo.slider_dialog.as_mut() {
            dialog.show();
        }
    });
}

extern "C" fn slide(event: Obj) {
    DEMO.with_borrow_mut(|demo| {
        if let Some(dialog) = demo.slider_dialog.as_mut() {
            dialog.drag(event);
        } else if let Some(slider) = demo.slider.as_mut() {
            slider.drag(event);
        }
    });
}

extern "C" fn reset_slide(_: Obj) {
    DEMO.with_borrow_mut(|demo| {
        if let Some(slider) = demo.slider.as_mut() {
            slider.reset();
        }
    });
}

extern "C" fn select_page(event: Obj) {
    let index = unsafe { lvx_event_get_user_data(event) };
    let pager = DEMO.with_borrow(|demo| {
        demo.pager
            .as_ref()
            .map(|(pager, width, _)| (*pager, *width))
    });
    if let Some((pager, width)) = pager {
        unsafe { lvx_object_scroll_to_x(pager, index as i32 * width, 1) };
    }
}

extern "C" fn sync_page(_: Obj) {
    DEMO.with_borrow_mut(|demo| {
        if let Some((pager, width, indicator)) = demo.pager.as_mut() {
            indicator.paint(page_indicator::position_in(*pager, 3, *width));
        }
    });
}

/// Keeps the original geometry of controls with fixed-size device APIs. The
/// fitted group is rendered and hit-tested inside the selected device's canvas.
unsafe fn fixed_widget(root: Obj, safe: Rect, component: &str) -> Option<i32> {
    let width = page::WIDTH;
    let height = match component {
        "keyboard" | "menu" => page::HEIGHT,
        "countdown-card" => 156,
        _ => 84,
    };
    let scale = (safe.w * 256 / width).min(safe.h * 256 / height).min(256);
    let panel = unsafe {
        cards::container(
            root,
            safe.center_x() - width * scale / 512,
            safe.y,
            width,
            height,
        )
    };
    if panel.is_null() {
        return None;
    }
    unsafe {
        match component {
            "keyboard" => {
                let mut keyboard = Keyboard::new(
                    panel,
                    Labels {
                        title: "Keyboard\0",
                        space: "Space",
                        delete: "Delete",
                        done: "Done\0",
                    },
                    key_input,
                    noop,
                    noop,
                )?;
                lvx_object_set_size(keyboard.root, width, height);
                keyboard.load(b"Aeris");
                DEMO.with_borrow_mut(|demo| demo.keyboard = Some(keyboard));
            }
            "menu" => {
                let card = cards::jump_card_in(
                    panel,
                    Rect::new(4, 112, 328, 98),
                    "Tea timer",
                    "Tap to open menu",
                    Default::default(),
                )
                .0;
                let menu = CardMenu::new(
                    panel,
                    close_menu,
                    [
                        ("Edit", 0xFFFFFF, close_menu),
                        ("Remove", 0xFF8888, close_menu),
                    ],
                )?;
                DEMO.with_borrow_mut(|demo| demo.menu = Some((menu, card)));
                lv::bind(card, open_menu, 0);
            }
            "countdown-card" => {
                countdown_demo(panel, 8, width)?;
            }
            _ => {
                switcher_demo(panel, 8)?;
            }
        }
    }
    for property in [lv::TRANSFORM_PIVOT_X, lv::TRANSFORM_PIVOT_Y] {
        lv::style(panel, property, 0);
    }
    for property in [lv::TRANSFORM_SCALE_X, lv::TRANSFORM_SCALE_Y] {
        lv::style(panel, property, scale as u32);
    }
    Some(safe.y + ((height * scale) as u32).div_ceil(256) as i32)
}

unsafe fn switcher_demo(root: Obj, y: i32) -> Option<i32> {
    let (row, label) = unsafe { cards::switcher(root, y, switch_step) };
    if label.is_null() {
        return None;
    }
    unsafe { lvx_label_set_text(label, c"Stage 1".as_ptr().cast()) };
    DEMO.with_borrow_mut(|demo| demo.feedback = Some(label));
    let [_, _, _, bottom] = unsafe { lvx_object_coords(row) };
    Some(bottom + 9)
}

unsafe fn countdown_demo(root: Obj, y: i32, width: i32) -> Option<i32> {
    let options = cards::CardOptions::default();
    let card = unsafe {
        CountdownCard::new_with_options(
            root,
            y,
            *TIMER_SAMPLES[0],
            "Tea timer",
            CardActions {
                open: update_page,
                menu: update_page,
                toggle: toggle_countdown,
                data: 0,
            },
            options,
        )
    }?;
    let feedback_y = y + countdown_card::height(options.show_subtitle) + 12;
    let label = unsafe {
        lv::label(
            root,
            b"\0",
            0,
            feedback_y,
            width,
            32,
            Color::PrimaryText.resolve(),
            Font::Small24,
        )
    };
    DEMO.with_borrow_mut(|demo| {
        demo.countdown = Some(card);
        demo.feedback = Some(label);
        demo.remaining = 150;
    });
    Some(feedback_y + 36)
}

extern "C" fn key_input(event: Obj) {
    DEMO.with_borrow_mut(|demo| {
        if let Some(keyboard) = demo.keyboard.as_mut() {
            keyboard.handle_key(event);
        }
    });
}

extern "C" fn open_menu(_: Obj) {
    DEMO.with_borrow(|demo| {
        if let Some((menu, card)) = demo.menu {
            unsafe { menu.show(card) };
        }
    });
}

extern "C" fn close_menu(_: Obj) {
    DEMO.with_borrow(|demo| {
        if let Some((menu, _)) = demo.menu {
            unsafe { menu.hide() };
        }
    });
}

extern "C" fn switch_step(event: Obj) {
    let forward = unsafe { lvx_event_get_user_data(event) } == 1;
    DEMO.with_borrow_mut(|demo| {
        demo.value = (demo.value + if forward { 1 } else { 2 }) % 3;
        if let Some(label) = demo.feedback {
            let name = [c"Stage 1", c"Stage 2", c"Stage 3"][demo.value as usize];
            unsafe { lvx_label_set_text(label, name.as_ptr().cast()) };
        }
    });
}

fn paint_countdown(demo: &mut Demo, state: CardState) {
    if let Some(card) = demo.countdown.as_mut() {
        let time = format!("00:{:02}:{:02}", demo.remaining / 60, demo.remaining % 60);
        if let Ok(bytes) = time.as_bytes().try_into() {
            if card.render(bytes, state, demo.remaining * STEPS / 150, true) {
                start_ticker(demo);
            }
        }
    }
}

extern "C" fn toggle_countdown(_: Obj) {
    DEMO.with_borrow_mut(|demo| {
        if let Some(timer) = demo.countdown_ticker.take() {
            unsafe { lvx_timer_delete(timer) };
            paint_countdown(demo, CardState::Paused);
        } else {
            if demo.remaining == 0 {
                demo.remaining = 150;
            }
            let timer = unsafe { lvx_timer_create(count_down, 1000, NULL) };
            if !timer.is_null() {
                demo.countdown_ticker = Some(timer);
                paint_countdown(demo, CardState::Running);
            }
        }
    });
}

extern "C" fn count_down(timer: Obj) {
    DEMO.with_borrow_mut(|demo| {
        demo.remaining = demo.remaining.saturating_sub(1);
        if demo.remaining == 0 {
            unsafe { lvx_timer_delete(timer) };
            demo.countdown_ticker = None;
            paint_countdown(demo, CardState::Ready);
        } else {
            paint_countdown(demo, CardState::Running);
        }
    });
}
