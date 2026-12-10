// 列表手动排序的纯函数（无 Vue、无 DOM），供文档切换菜单的拖拽排序使用。

// 把 id 挪到 toIndex（按移除自身后的列表计）；越界夹紧，未变化时返回原数组（便于引用比较）。
export const moveId = (ids, id, toIndex) => {
    const fromIndex = ids.indexOf(id)
    if (fromIndex === -1) return ids

    const rest = ids.filter((item) => item !== id)
    const target = Math.max(0, Math.min(Math.trunc(toIndex), rest.length))
    if (target === fromIndex) return ids

    return [...rest.slice(0, target), id, ...rest.slice(target)]
}

// 拖拽落点：其余各行（不含被拖行，按显示顺序）的垂直中线里，有几条在指针上方，就插到第几位。
export const dropIndexFor = (midpoints, pointerY) => midpoints.filter((mid) => mid < pointerY).length
