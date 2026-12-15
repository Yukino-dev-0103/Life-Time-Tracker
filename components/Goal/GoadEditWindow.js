/**
 * @jsx React.DOM
 */

var React = require('react');
var $ = require('jquery');
var Moment = require('moment');
var ReactBootStrap = require('react-bootstrap');
var Button = ReactBootStrap.Button;
var Modal = ReactBootStrap.Modal;
var OverlayTrigger = ReactBootStrap.OverlayTrigger;
var Popover = ReactBootStrap.Popover;
var ModalTrigger = ReactBootStrap.ModalTrigger;
var Input = ReactBootStrap.Input;
var ReactPropTypes = React.PropTypes;
var numeral = require('numeral');
var cx = require('react/lib/cx');
var _ = require('lodash');
var extend = require('extend');

/** Components */
var TimeInput = require('../../components/TimeInput');
var HelpDocument = require('../../components/HelpDocument');
var Scroller = require('../../components/Scroller');
var i18n = require('../../utils/i18n');

/** Constant */
var EMPTY_FUN = function () {};


module.exports = React.createClass({

    getDefaultProps: function () {
        return {
            onSave: EMPTY_FUN
        };
    },

    getInitialState: function () {
        var goal = this.props.goal;
        return extend({}, goal);
    },

    render: function() {
        var that = this;
        var goal = this.props.goal;
        var title = goal ? i18n.t('goalEdit.editTitle') : i18n.t('goalEdit.createTitle');
        return (
            <Modal {...this.props} bsStyle="primary" title={title} animation={true}>
                <div className="modal-body">
                    <Input type='text' label={i18n.t('goalEdit.name')} placeholder={i18n.t('goalEdit.namePlaceholder')} value={this.state.name} onChange={this.onNameChange} ref="name"/>
                    <TimeInput type='text' label={i18n.t('goalEdit.estimatedTime')} placeholder={i18n.t('goalEdit.timePlaceholder')}
                        value={this.state.estimatedTime}
                        onChange={this.onEstimatedTimeChange}/>
                    {this.renderGranularity()}
                    <div className="form-group">
                        <label className="control-label">
                            {i18n.t('goalEdit.filterConfig')}
                            <OverlayTrigger trigger="click" placement="right" overlay={this.renderHelp()} bsStyle="info">
                                <i className="filter-help fa fa-question-circle" style={{marginLeft: 10}}/>
                            </OverlayTrigger>
                        </label>
                        <pre id="ltt_c-CreateAddGoalModal-filterEditor" className="ltt_c-CreateAddGoalModal-filterEditor"/>
                        <div className="help-block">
                            {i18n.t('goalEdit.filterHelp')}
                        </div>
                    </div>
                </div>
                <div className="modal-footer">
                    <Button onClick={this.props.onRequestHide}>{i18n.t('common.close')}</Button>
                    <Button bsStyle="primary" onClick={this._onSave}>{i18n.t('common.save')}</Button>
                </div>
            </Modal>
        );
    },

    renderHelp: function () {
        return (
            <Popover title={i18n.t('goalEdit.filterHelpTitle')} className="ltt_c-CreateAddGoalModal-helpTip">
                <Scroller height={200} ref="scroller">
                    <HelpDocument src="./help/goal.filter.md" onLoaded={function () {
                        this.refs.scroller.refresh();
                    }.bind(this)}/>
                </Scroller>
            </Popover>
        );
    },

    renderGranularity: function () {
        var that = this;
        var granularity = this.state.granularity;
        return (
            <div className="form-group">
                <label className="control-label" style={{display: 'block'}}>{i18n.t('goalEdit.displayType')}</label>
                <div className="btn-group">
                {[
                    {label: i18n.t('goalEdit.day'), value: 'day'},
                    {label: i18n.t('goalEdit.week'), value: 'week'},
                    {label: i18n.t('goalEdit.month'), value: 'month'},
                    {label: i18n.t('goalEdit.year'), value: 'year'},
                ].map(function (btn) {
                    var className = "btn btn-xs btn-default";
                    if (btn.value === granularity) {
                        className += ' active';
                    }
                    return <button className={className}
                        onClick={that.onGranularityChange.bind(that, btn.value)}>{btn.label}</button>;
                })}
                </div>
            </div>
        );
    },

    onGranularityChange: function (value) {
        this.setState({
            granularity: value
        });
    },

    initEditor: function () {
        var goal = this.props.goal;
        var that = this;
        var editor = ace.edit('ltt_c-CreateAddGoalModal-filterEditor');
        this.editor = editor;
        editor.setTheme("ace/theme/github");
        editor.renderer.setShowGutter(false); //hide the linenumbers
        var session = editor.getSession();
        session.setMode("ace/mode/json");
        session.setUseWrapMode(true);
        editor.setOptions({
            enableSnippets: true,
            enableBasicAutocompletion: true,
            enableLiveAutocompletion: false
        });
        if (goal) {
            editor.setValue(goal.filter, -1);
        }
        session.on('change', _.debounce(function (e) {
            var content = session.getValue();
            content = content.trim();
            var data = {
                filter: content,
                filterParseSuccess: that._isFilterValid(content)
            };
            that.setState(data);
        }, 200));
    },

    getGoal: function () {
        if (this.state.filterParseSuccess === false) {
            return null;
        }
        return this.state;
    },

    _isFilterValid: function (filterStr) {
        try {
            JSON.parse(filterStr);
            return true;
        } catch (e) {
            return false;
        }
    },

    onNameChange: function () {
        this.setState({
            name: this.refs.name.getValue()
        });
    },

    onEstimatedTimeChange: function (time) {
        this.setState({
            estimatedTime: time
        });
    },

    _onSave: function () {
        var goal = this.getGoal();
        if (goal) {
            this.props.onSave(goal);
        }
    },

    componentDidMount: function () {
        this.initEditor();
    }
});