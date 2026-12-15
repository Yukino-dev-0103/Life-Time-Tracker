/**
 * Language switcher (zh / en)
 * @jsx React.DOM
 */

var React = require('react');
var i18n = require('../utils/i18n');

var LanguageSwitcher = React.createClass({

    render: function () {
        var lang = i18n.getLanguage();
        return (
            <button type="button"
                className="btn btn-default ltt_c-langSwitch"
                title={i18n.t('header.language')}
                onClick={this.onToggle}>
                <i className="fa fa-language"></i>
                <span className="ltt_c-langSwitch-options">
                    <span className={"ltt_c-langSwitch-option" + (lang === 'zh' ? ' active' : '')}>{i18n.t('header.langZh')}</span>
                    <span className={"ltt_c-langSwitch-option" + (lang === 'en' ? ' active' : '')}>{i18n.t('header.langEn')}</span>
                </span>
            </button>
        );
    },

    onToggle: function (e) {
        e.preventDefault();
        i18n.toggle();
    }

});

module.exports = LanguageSwitcher;
