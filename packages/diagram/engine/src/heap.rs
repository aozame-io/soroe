//! Places by what the whole way costs over them, the cheapest first; of those as cheap, the one furthest ahead.

#[derive(Clone, Copy, Debug)]
pub struct Entry {
    /// What the whole way costs at least, over this place.
    pub least: f64,
    /// What it cost so far.
    pub cost: f64,
    /// Of two that are as cheap, the one with more of this is first.
    pub ahead: f64,
    pub place: usize,
}

impl Entry {
    fn is_before(&self, other: &Self) -> bool {
        self.least < other.least || (self.least <= other.least && self.ahead > other.ahead)
    }
}

#[derive(Default)]
pub struct Heap(Vec<Entry>);

impl Heap {
    pub fn clear(&mut self) {
        self.0.clear();
    }

    pub fn put(&mut self, entry: Entry) {
        let entries = &mut self.0;
        let mut at = entries.len();
        entries.push(entry);
        while at > 0 {
            let up = (at - 1) / 2;
            if !entry.is_before(&entries[up]) {
                break;
            }
            entries[at] = entries[up];
            at = up;
        }
        entries[at] = entry;
    }

    pub fn take(&mut self) -> Option<Entry> {
        let entries = &mut self.0;
        let last = entries.pop()?;
        let Some(&first) = entries.first() else {
            return Some(last);
        };
        let mut at = 0;
        loop {
            let left = 2 * at + 1;
            if left >= entries.len() {
                break;
            }
            let right = left + 1;
            let down = if right < entries.len() && entries[right].is_before(&entries[left]) {
                right
            } else {
                left
            };
            if !entries[down].is_before(&last) {
                break;
            }
            entries[at] = entries[down];
            at = down;
        }
        entries[at] = last;
        Some(first)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_the_cheapest_first() {
        let mut heap = Heap::default();
        for (place, least) in [5.0, 1.0, 4.0, 1.0, 3.0, 9.0, 0.0].into_iter().enumerate() {
            heap.put(Entry {
                least,
                cost: 0.0,
                ahead: 0.0,
                place,
            });
        }
        let order: Vec<f64> = std::iter::from_fn(|| heap.take().map(|entry| entry.least)).collect();
        assert_eq!(order, [0.0, 1.0, 1.0, 3.0, 4.0, 5.0, 9.0]);
        assert!(heap.take().is_none());
    }
}
